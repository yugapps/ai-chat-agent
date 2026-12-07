import { after } from 'next/server';
import type Anthropic from '@anthropic-ai/sdk';
import { CAPTURE_LEAD_TOOL, anthropic, buildSystemPrompt, selectModel } from './agent';
import { sendLeadNotification } from './email';
import { getStore } from './store';
import type { Channel, ChatMessage, ClientConfig, Lead, Urgency } from './types';

/**
 * The agent core: everything needed to hold one conversation, with no knowledge
 * of where the messages came from or how the reply gets back to the person.
 *
 * This is the seam that lets the same brain serve more than one channel. The
 * website adapter and a future WhatsApp adapter both call `runAgent` and differ
 * only in how they obtain the transcript and how they deliver `reply`. Nothing
 * in here imports the widget, and nothing here knows a webhook exists.
 */

export type RunOptions = {
  client: ClientConfig;
  /** Full history including the newest visitor message. */
  messages: ChatMessage[];
  channel: Channel;
  /**
   * When set, a lead already exists for this thread, so a second capture is a
   * no-op. Passing it stops a visitor from creating duplicates by changing
   * their mind, or by two tabs racing.
   */
  leadId?: string;
  /** Overrides the heuristic model choice. Used by tests. */
  model?: string;
};

export type RunResult = {
  reply: string;
  leadCaptured: boolean;
  lead?: Lead;
  model: string;
};

export async function runAgent({
  client,
  messages,
  channel,
  leadId: existingLeadId,
  model: forcedModel,
}: RunOptions): Promise<RunResult> {
  const api = anthropic();
  const system = buildSystemPrompt(client, channel);
  const transcript: Anthropic.MessageParam[] = messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user');
  const model = forcedModel ?? selectModel(lastUserMessage?.content ?? '');

  let lead: Lead | undefined;
  let leadCaptured = Boolean(existingLeadId);

  /*
   * Four turns is enough for the model to call capture_lead and then write the
   * handoff message. Anything longer means the model is looping, and the reply
   * below falls back to something honest rather than stalling the visitor.
   */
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

    if (toolUses.length === 0) {
      const reply = textBlocks.map((b) => b.text).join('\n').trim();
      return { reply: toPlainText(reply) || fallbackReply(client.name), leadCaptured, lead, model };
    }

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

      lead = buildLead(toolUse.input, client, messages, channel);
      await getStore().saveLead(lead);

      // Best effort. If email fails the lead is still stored and visible in the
      // dashboard, so never let this throw into the visitor flow.
      // after() keeps the serverless function alive until the email is sent.
      const capturedLead = lead;
      after(() =>
        sendLeadNotification(capturedLead, client).catch((err) =>
          console.error('[agent] lead email failed', err),
        ),
      );

      leadCaptured = true;
      toolResults.push({
        type: 'tool_result',
        tool_use_id: toolUse.id,
        content: `Lead saved with id ${lead.id}. The owner has been notified. Now tell the visitor what happens next.`,
      });
    }

    if (toolResults.length === 0) break;

    transcript.push({ role: 'assistant', content: response.content as never });
    transcript.push({ role: 'user', content: toolResults });
  }

  return { reply: fallbackReply(client.name), leadCaptured, lead, model };
}

function buildLead(
  input: unknown,
  client: ClientConfig,
  messages: ChatMessage[],
  channel: Channel,
): Lead {
  const data = (input ?? {}) as Record<string, unknown>;
  const urgency = (['emergency', 'soon', 'planning'] as const).includes(data.urgency as Urgency)
    ? (data.urgency as Urgency)
    : 'soon';

  return {
    id: `lead_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    clientId: client.id,
    clientName: client.name,
    // Never "unknown" as the placeholder: it reads like a bug to the owner
    // scanning their leads. Say which channel the person came in on instead.
    name:
      String(data.name ?? '').trim() ||
      (channel === 'whatsapp' ? 'WhatsApp contact' : 'Website visitor'),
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

export function fallbackReply(clientName: string): string {
  return `I hit a snag on my end. You can reach ${clientName} directly and someone will get back to you shortly.`;
}

/**
 * Strips markdown before a reply leaves the server.
 *
 * Both channels render plain text, and the failure modes differ but both look
 * broken. The widget renders with textContent, so asterisks show up literally.
 * WhatsApp *interprets* asterisks as bold and _underscores_ as italic, so the
 * same text reads as a formatting accident rather than a typo. Cleaning it once
 * here means neither channel has to defend itself separately.
 */
export function toPlainText(value: string): string {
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

/**
 * Keeps the stored transcript bounded.
 *
 * The model only ever sees the last MAX_TURNS, so older messages are dead weight
 * in the row. Capping matters because threads accumulate for every visitor who
 * opens the chat, and an uncapped jsonb array is a slow query waiting to happen.
 */
export const MAX_STORED_MESSAGES = 60;
export const MAX_TURNS = 24;

export function normaliseMessages(messages: ChatMessage[]): ChatMessage[] {
  return messages
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
}

export function trimForModel(messages: ChatMessage[]): ChatMessage[] {
  return messages.slice(-MAX_TURNS);
}