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
  /** SHA-256 of the client portal password. Never the password itself. */
  portalHash?: string;
  /** When false the client cannot sign in to their portal at all. */
  portalEnabled?: boolean;
};

export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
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
  savePortalToken(token: PortalToken): Promise<void>;
  consumePortalToken(id: string): Promise<PortalToken | null>;
  countPortalTokens(clientId: string): Promise<number>;
};
