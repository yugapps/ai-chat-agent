import { NextResponse } from 'next/server';
import type Anthropic from '@anthropic-ai/sdk';
import {
  CAPTURE_LEAD_TOOL,
  anthropic,
  buildSystemPrompt,
  selectModel,
} from '@/lib/agent';
import { sendLeadNotification } from '@/lib/email';
import { clientKey, rateLimit } from '@/lib/rate-limit';
import { getStore } from '@/lib/store';
import type { ChatMessage, ClientConfig, Lead, Urgency } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_TURNS = 24;

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type, x-widget-key',
  'Access-Control-Max-Age': '86400',
};

type ChatBody = {
  clientId?: string;
  messages?: ChatMessage[];
  sessionId?: string;
  key?: string;
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: Request) {
  let body: ChatBody;
  try {
    body = (await request.json()) as ChatBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400, headers: CORS_HEADERS });
  }

  const { clientId, messages, key } = body;

  if (!clientId || typeof clientId !== 'string') {
    return NextResponse.json({ error: 'clientId is required' }, { status: 400, headers: CORS_HEADERS });
  }

  // Optional shared secret so a scraped key cannot be used to burn the client's
  // API budget from someone else's site.
  const expectedKey = process.env.GIM_WIDGET_KEY;
  if (expectedKey && key !== expectedKey) {
    return NextResponse.json({ error: 'Invalid widget key' }, { status: 401, headers: CORS_HEADERS });
  }

  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: 'messages is required' }, { status: 400, headers: CORS_HEADERS });
  }

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';
  const limit = await rateLimit(clientKey(ip, clientId));
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Too many messages. Please try again shortly.' },
      { status: 429, headers: { ...CORS_HEADERS, 'Retry-After': String(limit.retryInSeconds) } },
    );
  }

  const store = getStore();
  const client = await store.getClient(clientId);

  if (!client) {
    return NextResponse.json({ error: 'Unknown client' }, { status: 404, headers: CORS_HEADERS });
  }
  if (!client.active) {
    return NextResponse.json(
      { error: 'This assistant is currently offline.' },
      { status: 503, headers: CORS_HEADERS },
    );
  }

  const trimmed = messages
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-MAX_TURNS);

  const lastUserMessage = [...trimmed].reverse().find((m) => m.role === 'user');
  if (!lastUserMessage) {
    return NextResponse.json(
      { error: 'The last message must be from the visitor' },
      { status: 400, headers: CORS_HEADERS },
    );
  }

  const model = selectModel(lastUserMessage.content);

  try {
    const result = await runAgent({
      client,
      messages: trimmed,
      model,
    });

    return NextResponse.json(
      {
        reply: result.reply,
        leadCaptured: result.leadCaptured,
        model,
      },
      { headers: CORS_HEADERS },
    );
  } catch (error) {
    console.error('[chat] agent error', error);
    const message =
      error instanceof Error && error.message.includes('ANTHROPIC_API_KEY')
        ? error.message
        : 'Something went wrong on our end. Please try again or call us directly.';
    return NextResponse.json({ error: message }, { status: 502, headers: CORS_HEADERS });
  }
}

type RunResult = { reply: string; leadCaptured: boolean };

/**
 * Runs the tool-use loop. Claude may call capture_lead; we execute it, return the
 * result to the model, and let it write the visitor-facing handoff message.
 * A second capture in the same conversation is a no-op so a visitor cannot
 * create duplicate leads.
 */
async function runAgent({
  client,
  messages,
  model,
}: {
  client: ClientConfig;
  messages: ChatMessage[];
  model: string;
}): Promise<RunResult> {
  const api = anthropic();
  const system = buildSystemPrompt(client);
  const transcript: Anthropic.MessageParam[] = messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  let leadCaptured = false;

  for (let turn = 0; turn < 4; turn += 1) {
    const response = await api.messages.create({
      model,
      max_tokens: 1024,
      system,
      messages: transcript,
      tools: [CAPTURE_LEAD_TOOL],
    });

    const textBlocks = response.content.filter(
      (block): block is Anthropic.TextBlock => block.type === 'text',
    );
    const toolUses = response.content.filter(
      (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use',
    );

    if (toolUses.length > 0) {
      const toolResults: Anthropic.ToolResultBlockParam[] = [];

      for (const toolUse of toolUses) {
        if (toolUse.name !== 'capture_lead') continue;

        if (leadCaptured) {
          toolResults.push({
            type: 'tool_result',
            tool_use_id: toolUse.id,
            content: 'This lead was already saved. Confirm the handoff to the visitor.',
          });
          continue;
        }

        const lead = buildLead(toolUse.input, client.id, client.name, messages);
        await getStore().saveLead(lead);

        // Best effort. If email fails the lead is still stored and visible in
        // the dashboard, so never let this throw into the visitor flow.
        sendLeadNotification(lead, client).catch((err) =>
          console.error('[chat] lead email failed', err),
        );

        leadCaptured = true;
        toolResults.push({
          type: 'tool_result',
          tool_use_id: toolUse.id,
          content: `Lead saved with id ${lead.id}. The owner has been notified. Now tell the visitor what happens next.`,
        });
      }

      if (toolResults.length === 0) {
        break;
      }

      transcript.push({ role: 'assistant', content: response.content as never });
      transcript.push({ role: 'user', content: toolResults });
      continue;
    }

    const reply = textBlocks.map((b) => b.text).join('\n').trim();
    return { reply: toPlainText(reply) || fallbackReply(client.name), leadCaptured };
  }

  return { reply: fallbackReply(client.name), leadCaptured };
}

function buildLead(
  input: unknown,
  clientId: string,
  clientName: string,
  messages: ChatMessage[],
): Lead {
  const data = (input ?? {}) as Record<string, unknown>;
  const urgency = (['emergency', 'soon', 'planning'] as const).includes(data.urgency as Urgency)
    ? (data.urgency as Urgency)
    : 'soon';

  return {
    id: `lead_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    clientId,
    clientName,
    name: String(data.name ?? 'Website visitor').trim() || 'Website visitor',
    phone: data.phone ? String(data.phone).trim() : undefined,
    email: data.email ? String(data.email).trim() : undefined,
    serviceNeeded: String(data.service_needed ?? 'General enquiry').trim(),
    urgency,
    notes: data.notes ? String(data.notes).trim() : undefined,
    transcript: messages,
    status: 'new',
    createdAt: new Date().toISOString(),
  };
}

function fallbackReply(clientName: string): string {
  return `I hit a snag on my end. You can reach ${clientName} directly and someone will get back to you shortly.`;
}

/**
 * The widget renders with textContent, so any markdown the model emits shows up
 * as literal asterisks and hashes to the visitor. The system prompt forbids
 * markdown, but this is the guarantee that it never reaches a customer.
 */
function toPlainText(value: string): string {
  return value
    .replace(/```[a-z]*\n?([\s\S]*?)```/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*\*([^*]+)\*\*\*/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1$2')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}[-*+]\s+/gm, '- ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
