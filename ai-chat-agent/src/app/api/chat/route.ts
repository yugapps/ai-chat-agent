import { NextResponse } from 'next/server';
import {
  MAX_STORED_MESSAGES,
  normaliseMessages,
  runAgent,
  trimForModel,
} from '@/lib/conversation';
import { clientKey, rateLimit } from '@/lib/rate-limit';
import { getStore } from '@/lib/store';
import type { ChatMessage, ClientConfig, Thread } from '@/lib/types';

/**
 * The website adapter.
 *
 * This file does three things and nothing else: work out who is talking and what
 * they just said, hand that to the agent core, and deliver the reply. The
 * conversation itself, the model choice, and lead capture all live in
 * lib/conversation.ts, which knows nothing about widgets or webhooks. A future
 * WhatsApp adapter will sit beside this one and call the same core.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type, x-widget-key',
  'Access-Control-Max-Age': '86400',
};

/** Long enough to be forgiving of an accidental paste, short enough to stay a chat. */
const MAX_MESSAGE_CHARS = 4000;

type ChatBody = {
  clientId?: string;
  /** Newest visitor message. Preferred: history comes from the stored thread. */
  message?: string;
  /**
   * Full history, sent by widget versions before threads existed. Still accepted
   * so a cached copy of the old widget keeps working after a deploy.
   */
  messages?: ChatMessage[];
  sessionId?: string;
  key?: string;
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

/**
 * Everything the widget needs to boot, plus the conversation to resume.
 *
 * This also carries the client's display name and their own greeting. The
 * widget used to fetch those from /api/clients, which sits behind the console
 * password, so that request 401'd on every page load and the header always fell
 * back to the agency brand. Its greeting was also hardcoded in JavaScript, which
 * meant the opening message a client writes during onboarding is never actually
 * shown to their visitors.
 *
 * Everything returned here is already public: the client name and opening
 * message appear on their own website, and the client slug is in the script tag.
 * Messages are included only for a session id that matches a stored thread.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const clientId = url.searchParams.get('clientId');
  const sessionId = url.searchParams.get('sessionId');
  const key = url.searchParams.get('key');

  const empty = { messages: [], leadCaptured: false, client: null };

  const expectedKey = process.env.GIM_WIDGET_KEY;
  if (!clientId || !sessionId || (expectedKey && key !== expectedKey)) {
    return NextResponse.json(empty, { headers: CORS_HEADERS });
  }

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';
  const limit = await rateLimit(clientKey(ip, `${clientId}:resume`));
  if (!limit.ok) {
    return NextResponse.json(
      empty,
      { status: 429, headers: { ...CORS_HEADERS, 'Retry-After': String(limit.retryInSeconds) } },
    );
  }

  const store = getStore();

  let client: ClientConfig | null = null;
  try {
    client = await store.getClient(clientId);
  } catch {
    return NextResponse.json(empty, { headers: CORS_HEADERS });
  }

  if (!client) {
    return NextResponse.json(empty, { headers: CORS_HEADERS });
  }

  let thread: Thread | null = null;
  try {
    thread = await store.getThread(clientId, 'web', sessionId.slice(0, 120));
  } catch {
    // Migration 0004 may not be applied yet. The config is still worth
    // returning; this visitor just starts a fresh conversation.
  }

  return NextResponse.json(
    {
      messages: thread?.messages ?? [],
      leadCaptured: Boolean(thread?.leadId),
      client: { name: client.name, greeting: client.greeting, active: client.active, theme: client.theme },
    },
    { headers: CORS_HEADERS },
  );
}

export async function POST(request: Request) {
  let body: ChatBody;
  try {
    body = (await request.json()) as ChatBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400, headers: CORS_HEADERS });
  }

  const { clientId, message, messages, sessionId, key } = body;

  if (!clientId || typeof clientId !== 'string') {
    return NextResponse.json({ error: 'clientId is required' }, { status: 400, headers: CORS_HEADERS });
  }

  // Optional shared secret so a scraped key cannot be used to burn the client's
  // API budget from someone else's site.
  const expectedKey = process.env.GIM_WIDGET_KEY;
  if (expectedKey && key !== expectedKey) {
    return NextResponse.json({ error: 'Invalid widget key' }, { status: 401, headers: CORS_HEADERS });
  }

  /*
   * Validate the payload. Whether `message` or only `messages` arrived decides
   * how history is rebuilt further down, so both are normalised here and neither
   * is preferred yet.
   */
  const newest = normaliseMessages(
    typeof message === 'string'
      ? [{ role: 'user' as const, content: message.slice(0, MAX_MESSAGE_CHARS) }]
      : [],
  );
  const clientHistory = normaliseMessages(Array.isArray(messages) ? messages : []);

  if (newest.length === 0 && clientHistory.length === 0) {
    return NextResponse.json({ error: 'message is required' }, { status: 400, headers: CORS_HEADERS });
  }
  // Whatever we end up sending, its final turn has to be the visitor's.
  const prospectiveLast = newest.length
    ? newest[newest.length - 1]
    : clientHistory[clientHistory.length - 1];
  if (prospectiveLast.role !== 'user') {
    return NextResponse.json(
      { error: 'The last message must be from the visitor' },
      { status: 400, headers: CORS_HEADERS },
    );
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

  const visitorKey = typeof sessionId === 'string' && sessionId ? sessionId.slice(0, 120) : null;

  /*
   * Reading the thread is best effort.
   *
   * If migration 0004 has not been applied yet, or the table is briefly
   * unreachable, the chat must still answer. Losing conversation history is a
   * degraded experience; losing the reply to someone who asked a question is a
   * broken product. So a read failure falls back to the stateless behaviour that
   * predates threads rather than throwing into the visitor's face.
   */
  let stored: Thread | null = null;
  try {
    stored = visitorKey ? await store.getThread(clientId, 'web', visitorKey) : null;
  } catch (err) {
    console.error('[chat] could not read thread, continuing without history', err);
  }

  /*
   * Assemble the history this turn is answered against.
   *
   * Three sources are in play and dropping any one costs the agent its memory:
   *
   *   stored    the persisted thread, which survives a refresh and a new tab
   *   messages  the client's own running history, sent by the widget each turn
   *   message   the single newest message
   *
   * An earlier version preferred `message` and ignored `messages` entirely. With
   * the threads table not yet applied, the stored side was always null, so the
   * model saw exactly one message and no context. It forgot the visitor's name
   * and number within a single turn and kept asking again, which is what "the AI
   * has no memory" looked like from the outside.
   *
   * `messages` is client-supplied and so never overrides the stored record; it
   * only fills a gap. The newest message always comes from `message`, so a
   * tampered history cannot rewrite what the visitor just said.
   */
  const storedHistory = stored ? stored.messages : [];
  const history =
    clientHistory.length > storedHistory.length ? [...clientHistory] : [...storedHistory];

  if (newest.length > 0) {
    const last = history[history.length - 1];
    // The widget pushes onto its own array before sending, so the newest message
    // is normally already the tail. Append only when genuinely new, or a retry
    // would duplicate it.
    const alreadyThere =
      last && last.role === 'user' && last.content === newest[newest.length - 1].content;
    if (!alreadyThere) history.push(newest[newest.length - 1]);
  }

  try {
    const result = await runAgent({
      client,
      messages: trimForModel(history),
      channel: 'web',
      leadId: stored?.leadId,
    });

    const nextMessages: ChatMessage[] = [
      ...history,
      { role: 'assistant' as const, content: result.reply },
    ].slice(-MAX_STORED_MESSAGES);

    /*
     * Persisting must never break the reply. The visitor is looking at a typing
     * indicator; a failed write should cost us the conversation history, not the
     * answer to their question.
     */
    if (visitorKey) {
      try {
        await store.saveThread(threadFor(clientId, visitorKey, stored, nextMessages, result.lead?.id ?? stored?.leadId));
      } catch (err) {
        console.error('[chat] could not save thread', err);
      }
    }

    return NextResponse.json(
      {
        reply: result.reply,
        leadCaptured: result.leadCaptured,
        model: result.model,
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

function threadFor(
  clientId: string,
  visitorKey: string,
  stored: Thread | null,
  messages: ChatMessage[],
  leadId?: string,
): Thread {
  const now = new Date().toISOString();
  return {
    id: stored?.id ?? `thread_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    clientId,
    channel: 'web',
    visitorKey,
    messages,
    leadId: leadId ?? stored?.leadId,
    createdAt: stored?.createdAt ?? now,
    updatedAt: now,
  };
}