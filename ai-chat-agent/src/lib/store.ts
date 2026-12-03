import { promises as fs } from 'node:fs';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DEMO_CLIENT, FARENIA_TRAVELS } from './demo-clients';
import { uniqueSlug } from './slug';
import type {
  ClientConfig,
  ClientInput,
  ClientPatch,
  ClientTheme,
  Lead,
  PortalToken,
  Prospect,
  Store,
  Thread,
} from './types';

const DATA_DIR = path.join(process.cwd(), '.data');
const LEADS_FILE = path.join(DATA_DIR, 'leads.json');
const CLIENTS_FILE = path.join(DATA_DIR, 'clients.json');
const TOKENS_FILE = path.join(DATA_DIR, 'portal-tokens.json');
const THREADS_FILE = path.join(DATA_DIR, 'threads.json');
const PROSPECTS_FILE = path.join(DATA_DIR, 'prospects.json');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const useSupabase = Boolean(supabaseUrl && supabaseKey);

// On Vercel the filesystem is ephemeral: every deploy, scale event, and cold
// start wipes it. A paid client's leads would silently vanish. This makes the
// failure loud in the logs and in the dashboard instead of quiet.
const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
if (isServerless && !useSupabase) {
  console.warn(
    [
      '',
      '  STORAGE WARNING',
      '  Running on serverless with file-based storage.',
      '  Leads saved now WILL be LOST on the next deploy, scale, or cold start.',
      '  Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before taking payments.',
      '',
    ].join('\n'),
  );
}

let cached: SupabaseClient | null = null;
function db(): SupabaseClient {
  if (!useSupabase) throw new Error('Supabase is not configured');
  if (!cached) cached = createClient(supabaseUrl!, supabaseKey!, { auth: { persistSession: false } });
  return cached;
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

async function writeJson<T>(file: string, value: T): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(file, JSON.stringify(value, null, 2), 'utf8');
}

const readLeadsFile = () => readJson<Lead[]>(LEADS_FILE, []);
const writeLeadsFile = (leads: Lead[]) => writeJson(LEADS_FILE, leads);
const readTokensFile = () => readJson<PortalToken[]>(TOKENS_FILE, []);
const writeTokensFile = (tokens: PortalToken[]) => writeJson(TOKENS_FILE, tokens);
const readThreadsFile = () => readJson<Thread[]>(THREADS_FILE, []);
const writeThreadsFile = (threads: Thread[]) => writeJson(THREADS_FILE, threads);
const readProspectsFile = () => readJson<Prospect[]>(PROSPECTS_FILE, []);
const writeProspectsFile = (p: Prospect[]) => writeJson(PROSPECTS_FILE, p);

// Until a real client is created, demo mode shows the bundled sample business.
// Once anything is saved, the file becomes the source of truth.
const readClientsFile = () => readJson<ClientConfig[] | null>(CLIENTS_FILE, null);

async function allDemoClients(): Promise<ClientConfig[]> {
  const saved = await readClientsFile();
  return saved ?? [DEMO_CLIENT, FARENIA_TRAVELS];
}

async function saveDemoClients(clients: ClientConfig[]): Promise<void> {
  await writeJson(CLIENTS_FILE, clients);
}

/** Drops expired or already-used tokens so the store cannot grow forever. */
function pruneTokens(tokens: PortalToken[]): PortalToken[] {
  const now = Date.now();
  return tokens.filter((t) => !t.usedAt && new Date(t.expiresAt).getTime() > now);
}

const demoStore: Store = {
  mode: 'demo',
  async getClients() {
    return allDemoClients();
  },
  async getClient(id) {
    const clients = await allDemoClients();
    return clients.find((c) => c.id === id) ?? null;
  },
  async getClientByEmail(email) {
    const needle = email.trim().toLowerCase();
    const clients = await allDemoClients();
    return clients.find((c) => c.email.trim().toLowerCase() === needle) ?? null;
  },
  async createClient(input) {
    const clients = await allDemoClients();
    const id = await uniqueSlug(
      input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, ''),
      clients.map((c) => c.id),
    );
    const client: ClientConfig = { ...input, id, active: true, portalEnabled: false };
    await saveDemoClients([...clients, client]);
    return client;
  },
  async updateClient(patch) {
    const clients = await allDemoClients();
    const index = clients.findIndex((c) => c.id === patch.id);
    if (index === -1) return null;
    const { id, active, ...rest } = patch;
    const next: ClientConfig = { ...clients[index], ...rest, id, active: active ?? clients[index].active };
    clients[index] = next;
    await saveDemoClients(clients);
    return next;
  },
  async setPortalAccess(id, hash, enabled) {
    return this.updateClient({ id, portalHash: hash ?? undefined, portalEnabled: enabled });
  },
  async saveLead(lead) {
    const leads = await readLeadsFile();
    leads.unshift(lead);
    await writeLeadsFile(leads);
  },
  async getLeads(clientId) {
    const leads = await readLeadsFile();
    return clientId ? leads.filter((l) => l.clientId === clientId) : leads;
  },
  async setClientActive(id, active) {
    return this.updateClient({ id, active });
  },
  async deleteClient(id) {
    const clients = await allDemoClients();
    const leads = await readLeadsFile();
    const leadsRemoved = leads.filter((l) => l.clientId === id).length;

    await saveDemoClients(clients.filter((c) => c.id !== id));
    await writeLeadsFile(leads.filter((l) => l.clientId !== id));

    const tokens = await readTokensFile();
    await writeTokensFile(tokens.filter((t) => t.clientId !== id));

    // Transcripts hold names, addresses, and phone numbers, so they are removed
    // with the client rather than lingering where nobody will clean them up.
    const threads = await readThreadsFile();
    await writeThreadsFile(threads.filter((t) => t.clientId !== id));

    return { ok: true, leadsRemoved };
  },
  async getThread(clientId, channel, visitorKey) {
    const threads = await readThreadsFile();
    return (
      threads.find(
        (t) => t.clientId === clientId && t.channel === channel && t.visitorKey === visitorKey,
      ) ?? null
    );
  },
  async saveThread(thread) {
    const threads = await readThreadsFile();
    const index = threads.findIndex(
      (t) =>
        t.clientId === thread.clientId &&
        t.channel === thread.channel &&
        t.visitorKey === thread.visitorKey,
    );
    if (index === -1) threads.push(thread);
    else threads[index] = thread;
    await writeThreadsFile(threads);
    return thread;
  },
  async getThreads(clientId, limit = 50) {
    const threads = await readThreadsFile();
    return threads
      .filter((t) => t.clientId === clientId)
      .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
      .slice(0, limit);
  },
  async saveProspect(prospect) {
    const prospects = await readProspectsFile();
    prospects.unshift(prospect);
    await writeProspectsFile(prospects);
  },
  async getProspects(source, limit = 100) {
    const prospects = await readProspectsFile();
    return (source ? prospects.filter((p) => p.source === source) : prospects).slice(0, limit);
  },
  async savePortalToken(token) {
    const tokens = pruneTokens(await readTokensFile());
    await writeTokensFile([token, ...tokens].slice(0, 50));
  },
  async consumePortalToken(id) {
    const tokens = pruneTokens(await readTokensFile());
    const match = tokens.find((t) => t.id === id);
    if (!match) return null;
    match.usedAt = new Date().toISOString();
    await writeTokensFile(tokens);
    return match;
  },
  async countPortalTokens(clientId) {
    const tokens = pruneTokens(await readTokensFile());
    return tokens.filter((t) => t.clientId === clientId).length;
  },
};

const supabaseStore: Store = {
  mode: 'supabase',
  async getClients() {
    const { data, error } = await db()
      .from('clients')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data ?? []).map(rowToClient);
  },
  async getClient(id) {
    const { data, error } = await db().from('clients').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data ? rowToClient(data) : null;
  },
  async getClientByEmail(email) {
    const { data, error } = await db()
      .from('clients')
      .select('*')
      .ilike('email', email.trim())
      .maybeSingle();
    if (error) throw error;
    return data ? rowToClient(data) : null;
  },
  async saveLead(lead) {
    const { error } = await db().from('leads').insert({
      id: lead.id,
      client_id: lead.clientId,
      client_name: lead.clientName,
      name: lead.name,
      phone: lead.phone ?? null,
      email: lead.email ?? null,
      service_needed: lead.serviceNeeded,
      urgency: lead.urgency,
      notes: lead.notes ?? null,
      source: lead.source ?? null,
      transcript: lead.transcript,
      status: lead.status,
      created_at: lead.createdAt,
    });
    if (error) throw error;
  },
  async getLeads(clientId) {
    let query = db().from('leads').select('*').order('created_at', { ascending: false });
    if (clientId) query = query.eq('client_id', clientId);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map(rowToLead);
  },
  async createClient(input) {
    const { data: existing } = await db().from('clients').select('id');
    const id = await uniqueSlug(
      input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, ''),
      (existing ?? []).map((r) => String(r.id)),
    );
    const { data, error } = await db()
      .from('clients')
      .insert({ ...rowFromInput(input), id, active: true })
      .select()
      .maybeSingle();
    if (error) throw error;
    return rowToClient(data!);
  },
  async updateClient(patch) {
    const { id, active, ...rest } = patch;
    const { data, error } = await db()
      .from('clients')
      .update({ ...rowFromInput(rest as ClientInput), ...(active === undefined ? {} : { active }) })
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) throw error;
    return data ? rowToClient(data) : null;
  },
  async setPortalAccess(id, hash, enabled) {
    const { data, error } = await db()
      .from('clients')
      .update({ portal_hash: hash, portal_enabled: enabled })
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) throw error;
    return data ? rowToClient(data) : null;
  },
  async setClientActive(id, active) {
    const { data, error } = await db().from('clients').update({ active }).eq('id', id).select().maybeSingle();
    if (error) throw error;
    return data ? rowToClient(data) : null;
  },
  async deleteClient(id) {
    /*
     * leads.client_id and portal_tokens.client_id are declared
     * ON DELETE CASCADE, so removing the client row removes their leads and any
     * outstanding sign-in links. Those tokens are the real hazard here: a live
     * magic link would otherwise keep working against a client record that no
     * longer exists.
     */
    const { data: gone, error: readError } = await db()
      .from('clients')
      .select('id')
      .eq('id', id)
      .maybeSingle();
    if (readError) throw readError;
    if (!gone) return { ok: false, leadsRemoved: 0 };

    const { count: leadsRemoved } = await db()
      .from('leads')
      .select('id', { count: 'exact', head: true })
      .eq('client_id', id);

    const { error } = await db().from('clients').delete().eq('id', id);
    if (error) throw error;

    return { ok: true, leadsRemoved: leadsRemoved ?? 0 };
  },
  async getThread(clientId, channel, visitorKey) {
    const { data, error } = await db()
      .from('threads')
      .select('*')
      .eq('client_id', clientId)
      .eq('channel', channel)
      .eq('visitor_key', visitorKey)
      .maybeSingle();
    if (error) throw error;
    return data ? rowToThread(data) : null;
  },
  async saveThread(thread) {
    /*
     * Upsert on the unique (client_id, channel, visitor_key) index rather than
     * by primary key. The caller may be creating the row for the first time, and
     * keying on id would silently insert a new thread every turn instead of
     * overwriting the one in progress.
     */
    const { data, error } = await db()
      .from('threads')
      .upsert(
        {
          id: thread.id,
          client_id: thread.clientId,
          channel: thread.channel,
          visitor_key: thread.visitorKey,
          messages: thread.messages,
          lead_id: thread.leadId ?? null,
          created_at: thread.createdAt,
          updated_at: thread.updatedAt,
        },
        { onConflict: 'client_id,channel,visitor_key' },
      )
      .select()
      .maybeSingle();
    if (error) throw error;
    return data ? rowToThread(data) : thread;
  },
  async getThreads(clientId, limit = 50) {
    const { data, error } = await db()
      .from('threads')
      .select('*')
      .eq('client_id', clientId)
      .order('updated_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []).map(rowToThread);
  },
  async saveProspect(prospect) {
    const { error } = await db().from('prospects').insert({
      id: prospect.id,
      name: prospect.name,
      business: prospect.business ?? null,
      email: prospect.email ?? null,
      phone: prospect.phone ?? null,
      area: prospect.area ?? null,
      message: prospect.message ?? null,
      source: prospect.source,
      status: prospect.status,
      created_at: prospect.createdAt,
    });
    if (error) throw error;
  },
  async getProspects(source, limit = 100) {
    let query = db()
      .from('prospects')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (source) query = query.eq('source', source);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map((row) => ({
      id: String(row.id),
      name: String(row.name ?? ''),
      business: row.business ? String(row.business) : undefined,
      email: row.email ? String(row.email) : undefined,
      phone: row.phone ? String(row.phone) : undefined,
      area: row.area ? String(row.area) : undefined,
      message: row.message ? String(row.message) : undefined,
      source: String(row.source ?? 'website'),
      status: String(row.status ?? 'new'),
      createdAt: String(row.created_at),
    }));
  },
  async savePortalToken(token) {
    const { error } = await db().from('portal_tokens').insert({
      id: token.id,
      client_id: token.clientId,
      email: token.email,
      expires_at: token.expiresAt,
      created_at: token.createdAt,
    });
    if (error) throw error;
    // Opportunistic cleanup; a stale row is harmless but the table should not
    // grow without bound.
    db()
      .from('portal_tokens')
      .delete()
      .lt('expires_at', new Date().toISOString())
      .then(
        () => undefined,
        () => undefined,
      );
  },
  async consumePortalToken(id) {
    // consume is a single atomic update, so a link cannot be used twice even if
    // two clicks land at the same moment.
    const { data, error } = await db()
      .from('portal_tokens')
      .update({ used_at: new Date().toISOString() })
      .eq('id', id)
      .is('used_at', null)
      .gt('expires_at', new Date().toISOString())
      .select()
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      id: String(data.id),
      clientId: String(data.client_id),
      email: String(data.email),
      expiresAt: String(data.expires_at),
      usedAt: data.used_at ? String(data.used_at) : undefined,
      createdAt: String(data.created_at),
    };
  },
  async countPortalTokens(clientId) {
    const { count, error } = await db()
      .from('portal_tokens')
      .select('id', { count: 'exact', head: true })
      .eq('client_id', clientId)
      .is('used_at', null)
      .gt('expires_at', new Date().toISOString());
    if (error) throw error;
    return count ?? 0;
  },
};

/**
 * Maps a partial input onto jsonb/text columns.
 *
 * Undefined keys MUST be dropped rather than sent. The portal knowledge editor
 * saves a partial patch (say, only `hours`), and if the other columns were
 * included as undefined they could be written as null, silently wiping a
 * client's name, services, and FAQs the moment they edited their hours.
 */
function rowFromInput(input: Partial<ClientInput>): Record<string, unknown> {
  const row: Record<string, unknown> = {
    name: input.name,
    tagline: input.tagline,
    greeting: input.greeting,
    phone: input.phone,
    email: input.email,
    service_area: input.serviceArea,
    hours: input.hours,
    services: input.services,
    faqs: input.faqs,
    policies: input.policies,
    tone: input.tone,
    theme: input.theme,
  };
  for (const key of Object.keys(row)) {
    if (row[key] === undefined) delete row[key];
  }
  return row;
}

// The clients table stores structured fields as jsonb columns; normalise here
// so the rest of the app only ever sees ClientConfig.
function rowToClient(row: Record<string, unknown>): ClientConfig {
  return {
    id: String(row.id),
    name: String(row.name),
    tagline: String(row.tagline ?? ''),
    greeting: String(row.greeting ?? ''),
    phone: String(row.phone ?? ''),
    email: String(row.email ?? ''),
    serviceArea: (row.service_area as string[]) ?? [],
    hours: (row.hours as string[]) ?? [],
    services: (row.services as ClientConfig['services']) ?? [],
    faqs: (row.faqs as ClientConfig['faqs']) ?? [],
    policies: (row.policies as ClientConfig['policies']) ?? {},
    tone: String(row.tone ?? ''),
    active: Boolean(row.active),
    theme: (row.theme as ClientTheme | undefined),
    portalHash: row.portal_hash ? String(row.portal_hash) : undefined,
    portalEnabled: Boolean(row.portal_enabled),
  };
}

function rowToThread(row: Record<string, unknown>): Thread {
  return {
    id: String(row.id),
    clientId: String(row.client_id),
    channel: (row.channel as Thread['channel']) ?? 'web',
    visitorKey: String(row.visitor_key ?? ''),
    messages: (row.messages as Thread['messages']) ?? [],
    leadId: row.lead_id ? String(row.lead_id) : undefined,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function rowToLead(row: Record<string, unknown>): Lead {
  return {
    id: String(row.id),
    clientId: String(row.client_id),
    clientName: String(row.client_name ?? ''),
    name: String(row.name ?? ''),
    phone: row.phone ? String(row.phone) : undefined,
    email: row.email ? String(row.email) : undefined,
    serviceNeeded: String(row.service_needed ?? ''),
    urgency: (row.urgency as Lead['urgency']) ?? 'soon',
    notes: row.notes ? String(row.notes) : undefined,
    source: row.source ? String(row.source) : undefined,
    transcript: (row.transcript as Lead['transcript']) ?? [],
    status: (row.status as Lead['status']) ?? 'new',
    createdAt: String(row.created_at),
  };
}

let store: Store | null = null;
export function getStore(): Store {
  if (!store) store = useSupabase ? supabaseStore : demoStore;
  return store;
}
