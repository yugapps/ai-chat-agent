export type Urgency = 'emergency' | 'soon' | 'planning';

export type ServiceOffering = {
  name: string;
  description: string;
  priceNote?: string;
};

export type Faq = { q: string; a: string };

export type ClientPolicies = {
  emergency?: string;
  payment?: string;
  licensing?: string;
  guarantees?: string;
  cancellation?: string;
};

export type ClientTheme = {
  /** Brand dark - launcher, header, user message bubbles */
  primary?: string;
  /** Brand light - status dot, send button, pulse animation */
  accent?: string;
  /** Panel background */
  bg?: string;
  /** Text on panel background */
  text?: string;
  /** White surfaces (chip, composer, foot) */
  surface?: string;
  /** Text on white surfaces */
  surfaceText?: string;
  /** Input/chip borders */
  border?: string;
  /** Agent message bubble background */
  agentBg?: string;
  /** Focus ring colour */
  focus?: string;
  /** Muted dots / secondary text */
  muted?: string;
  /** Footer text colour */
  footText?: string;
};

export type ClientConfig = {
  id: string;
  name: string;
  tagline: string;
  greeting: string;
  phone: string;
  email: string;
  serviceArea: string[];
  hours: string[];
  services: ServiceOffering[];
  faqs: Faq[];
  policies: ClientPolicies;
  tone: string;
  active: boolean;
  /** Per-client widget theme colours. Falls back to agency defaults when unset. */
  theme?: ClientTheme;
  /** SHA-256 of the client portal password. Never the password itself. */
  portalHash?: string;
  /** When false the client cannot sign in to their portal at all. */
  portalEnabled?: boolean;
};

export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

/**
 * Where a conversation came from. Today only the website widget uses it, but the
 * agent core is written against this rather than against the widget, so adding
 * a channel is a matter of naming it here.
 */
export type Channel = 'web' | 'whatsapp';

export const CHANNELS: Channel[] = ['web', 'whatsapp'];

/**
 * A persisted conversation.
 *
 * The widget used to keep the transcript in browser memory and re-send it every
 * turn. Persisting it means a refresh does not wipe the conversation, a second
 * tab picks up where the first left off, and conversations that never became
 * leads are still recoverable.
 */
export type Thread = {
  id: string;
  clientId: string;
  channel: Channel;
  /** web: opaque key from the widget. whatsapp: sender number in E.164 form. */
  visitorKey: string;
  messages: ChatMessage[];
  /** Set once this conversation produced a lead. */
  leadId?: string;
  createdAt: string;
  updatedAt: string;
};

export type LeadStatus = 'new' | 'contacted' | 'won' | 'lost';

export type Lead = {
  id: string;
  clientId: string;
  clientName: string;
  name: string;
  phone?: string;
  email?: string;
  serviceNeeded: string;
  urgency: Urgency;
  notes?: string;
  /** How the lead came in: 'chat' (AI widget) or 'form' (public endpoint). */
  source?: string;
  transcript: ChatMessage[];
  status: LeadStatus;
  createdAt: string;
};

/** What the onboarding form submits. Everything except id/active is user input. */
export type ClientInput = {
  name: string;
  tagline: string;
  greeting: string;
  phone: string;
  email: string;
  serviceArea: string[];
  hours: string[];
  services: ServiceOffering[];
  faqs: Faq[];
  policies: ClientPolicies;
  tone: string;
  theme?: ClientTheme;
};

export type ClientPatch = Partial<ClientInput> & {
  id: string;
  active?: boolean;
  portalHash?: string;
  portalEnabled?: boolean;
};

export type PortalToken = {
  /** SHA-256 of the emailed link token. The raw token is never stored. */
  id: string;
  clientId: string;
  email: string;
  expiresAt: string;
  usedAt?: string;
  createdAt: string;
};

/**
 * A sales enquiry from a public marketing page.
 *
 * Separate from Lead on purpose: leads belong to a paying client and become the
 * client's own data, whereas a prospect has no client yet. Conflating them would
 * either invent client records for people who never buy anything, or lose the
 * enquiries entirely.
 */
export type Prospect = {
  id: string;
  name: string;
  business?: string;
  email?: string;
  phone?: string;
  area?: string;
  message?: string;
  source: string;
  status: string;
  createdAt: string;
};

export type Store = {
  mode: 'supabase' | 'demo';
  getClients(): Promise<ClientConfig[]>;
  getClient(id: string): Promise<ClientConfig | null>;
  getClientByEmail(email: string): Promise<ClientConfig | null>;
  createClient(input: ClientInput): Promise<ClientConfig>;
  updateClient(patch: ClientPatch): Promise<ClientConfig | null>;
  setPortalAccess(id: string, hash: string | null, enabled: boolean): Promise<ClientConfig | null>;
  saveLead(lead: Lead): Promise<void>;
  getLeads(clientId?: string): Promise<Lead[]>;
  setClientActive(id: string, active: boolean): Promise<ClientConfig | null>;
  deleteClient(id: string): Promise<{ ok: boolean; leadsRemoved: number }>;
  getThread(clientId: string, channel: Channel, visitorKey: string): Promise<Thread | null>;
  saveThread(thread: Thread): Promise<Thread>;
  getThreads(clientId: string, limit?: number): Promise<Thread[]>;
  saveProspect(prospect: Prospect): Promise<void>;
  getProspects(source?: string, limit?: number): Promise<Prospect[]>;
  savePortalToken(token: PortalToken): Promise<void>;
  consumePortalToken(id: string): Promise<PortalToken | null>;
  countPortalTokens(clientId: string): Promise<number>;
};
