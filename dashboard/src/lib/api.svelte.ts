/** Everything that talks to the server. */
import type { Fields, Validator, Wire } from '#lib/values.ts';

export class Failure extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly requestId = '') { super(message); }
  /** The server is older than this page and doesn't know the request. */
  get missing() { return this.status === 404 && this.message === 'Not found.'; }
}

const KEY = 'pbvex-admin';
type Stored = { token: string; email: string; id: string };

function read(): { session: Stored; keep: boolean } | undefined {
  for (const store of [sessionStorage, localStorage]) {
    try {
      const s = JSON.parse(store.getItem(KEY) ?? 'null') as Stored | null;
      if (s && (claims(s.token).exp ?? 0) * 1000 > Date.now()) return { session: s, keep: store === localStorage };
    } catch { /* not ours */ }
  }
}

/** What a token says about itself. Only the server can tell whether it is genuine. */
export function claims(token: string): { exp?: number; collectionId?: string; type?: string; newEmail?: string; email?: string } {
  try {
    const bytes = Uint8Array.from(atob(token.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch { return {}; }
}

const found = read();
let keep = found?.keep ?? false;
/** The administrator who is signed in. */
export const session = $state({ token: found?.session.token ?? '', email: found?.session.email ?? '', id: found?.session.id ?? '', ended: false });

function store() {
  sessionStorage.removeItem(KEY);
  localStorage.removeItem(KEY);
  if (session.token) (keep ? localStorage : sessionStorage).setItem(KEY, JSON.stringify({ token: session.token, email: session.email, id: session.id }));
}

function take(token: string, record: { id: string; email?: string }) {
  Object.assign(session, { token, id: record.id, email: record.email ?? '', ended: false });
  store();
}

export function signOut(ended = false) {
  Object.assign(session, { token: '', email: '', id: '', ended });
  store();
}

async function send(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<any> {
  const token = session.token;
  const headers: Record<string, string> = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers['content-type'] = 'application/json';
  let reply: Response;
  try {
    reply = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal, cache: 'no-store' });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new Failure(0, 'offline', 'The server doesn’t answer.');
  }
  const text = await reply.text();
  let j: any = null;
  try { j = text ? JSON.parse(text) : null; } catch { /* a proxy may answer with a page */ }
  if (reply.ok) return j;
  // An answer to a token that was replaced meanwhile says nothing about the new one.
  if (reply.status === 401 && token && token === session.token && !j?.mfaId) signOut(true);
  const fields = Object.entries((j?.data ?? {}) as Record<string, { message?: string }>);
  const first = fields.find(([, x]) => typeof x?.message === 'string');
  const message = first ? `${first[0]}: ${first[1].message}` : (j?.message ?? `The server answered ${reply.status}.`);
  const failure = new Failure(reply.status, String(j?.code ?? ''), message, j?.requestId ?? '');
  if (j?.mfaId) Object.assign(failure, { mfaId: j.mfaId });
  throw failure;
}

export const reason = (e: unknown) => (e instanceof Error && e.message ? e.message : 'That didn’t work.');

const query = (given: Record<string, string | number | null | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(given)) if (v !== undefined && v !== null && v !== '') q.set(k, String(v));
  const text = q.toString();
  return text ? `?${text}` : '';
};
const e = encodeURIComponent;
const ADMIN = '/api/pbvex/admin';
const admins = '/api/collections/_superusers';
const records = (group: string, id = '') => `/api/collections/${e(group)}/records${id ? `/${e(id)}` : ''}`;

// --- signing in ---

type SignedIn = { token: string; record: { id: string; email?: string } };

/** Signs in, or returns what to enter the mailed code with when the server wants a second step. */
export async function signIn(email: string, password: string, stay: boolean): Promise<{ mfaId: string; otpId: string } | undefined> {
  keep = stay;
  try {
    const r = (await send('POST', `${admins}/auth-with-password`, { identity: email, password })) as SignedIn;
    take(r.token, r.record);
  } catch (x) {
    const mfaId = (x as { mfaId?: string }).mfaId;
    if (!mfaId) throw x;
    const { otpId } = await send('POST', `${admins}/request-otp`, { email });
    return { mfaId, otpId };
  }
}

export async function signInWithCode(step: { mfaId: string; otpId: string }, code: string) {
  const r = (await send('POST', `${admins}/auth-with-otp`, { ...step, password: code })) as SignedIn;
  take(r.token, r.record);
}

/** Asks for a new token once half of the current one's day is over. */
export async function refresh() {
  const { exp } = claims(session.token);
  if (!exp || exp * 1000 - Date.now() > 12 * 3_600_000) return;
  try {
    const r = (await send('POST', `${admins}/auth-refresh`, {})) as SignedIn;
    take(r.token, r.record);
  } catch { /* a 401 has signed out already, and anything else can wait for the next time */ }
}

export const forgot = (email: string) => send('POST', `${admins}/request-password-reset`, { email });
export const confirm = (action: 'verification' | 'password-reset' | 'email-change', token: string, more: object = {}) =>
  send('POST', `/api/collections/${e(claims(token).collectionId ?? 'users')}/confirm-${action}`, { token, ...more });

/** Whether the accounts that a token in an email is for can sign in with a password. */
export async function hasPassword(token: string): Promise<boolean> {
  try { return ((await send('GET', `/api/collections/${e(claims(token).collectionId ?? 'users')}/auth-methods`)) as { password?: { enabled?: boolean } }).password?.enabled !== false; } catch { return true; }
}

// --- the admin API ---

export type Deployment = { deploymentId: string; createdAt: string; activatedAt: string | null; active: boolean; previous: boolean; bundle: { sha256: string; size: number }; counts: { functions: number; tables: number; crons: number; components: number } };
export type Table = { component: string; name: string; documents: number; fields: Fields; indexes?: { name: string; fields: string[] }[] };
export type Doc = { _id: string; _creationTime: number; [field: string]: Wire };
export type Expression = { op: string; field?: string; value?: Wire; args?: Expression[] };
export type DocumentQuery = { component: string; table: string; index?: { name: string }; filter?: Expression; order: 'asc' | 'desc'; limit: number; cursor: string | null };
export type Fn = { name: string; component: string; module: string; export: string; type: 'query' | 'mutation' | 'action' | 'httpAction'; visibility: 'public' | 'internal'; args: Validator | null; returns: Validator | null; route: { method: string; path: string; prefix: string } | null };
export type RunResult = { ok: boolean; value?: Wire; failure?: string; error?: string; data?: Wire; durationMs: number; requestId: string; logs?: { time: string; level: string; message: string }[] };
export type LogEntry = { seq: number; time: string; level: string; message: string; fields: Record<string, Wire> };
export type Run = { seq: number; time: string; function: string; type: string; origin: string; durationMs: number; outcome: string; requestId: string };
export type Kept<K extends string, T> = { stream: string; oldest: number | null; newest: number | null } & Record<K, T[]>;
export type Job = { id: string; deploymentId: string; status: string; scheduledAt: string; started: string; finished: string; attempts: number; result?: Wire; error?: string; metadata?: Wire; function?: string; component?: string; args?: Wire };
export type Cron = { name: string; schedule: string; function: string; args: Wire; nextRun: string | null };
export type StoredFile = { storageId: string; filename: string; contentType: string; size: number; sha256: string; createdBy?: string; createdAt: string; width?: number; height?: number; thumbs?: string[] };
export type Group = { id: string; name: string; admins: boolean; accounts: number; fields: { name: string; type: string; required?: boolean }[]; signIn: { password: boolean; otp: boolean; mfa: boolean; oauth2: string[] }; templates?: Record<MailKind, Template>; settings?: GroupSettings };
/** `hasSecret` says that a client secret is stored. The secret itself can only be written. */
export type Provider = { name: string; clientId: string; displayName: string; hasSecret: boolean; authURL: string; tokenURL: string; userInfoURL: string };
/** Times are in seconds. */
export type GroupSettings = { signUp: 'open' | 'closed'; selfDelete: boolean; password: { enabled: boolean }; otp: { enabled: boolean; duration: number; length: number }; mfa: { enabled: boolean; duration: number }; oauth2: { enabled: boolean; providers: Provider[] } };
export type MailKind = 'verification' | 'passwordReset' | 'emailChange';
export type Template = { subject: string; body: string; custom: boolean };
export type Account = { id: string; email?: string; verified: boolean; emailVisibility: boolean; created: string; updated: string; [field: string]: Wire | undefined };
export type Overview = { version: string; startedAt: string; now: string; activeDeployment: { deploymentId: string; activatedAt: string } | null; counts: { tables: number; documents: number; files: number; fileBytes: number; accounts: number; admins: number; jobs: Record<string, number> }; databaseBytes: number | null };
export type Settings = Record<string, any>;

export const api = {
  overview: (): Promise<Overview> => send('GET', `${ADMIN}/overview`),

  deployments: (): Promise<{ deployments: Deployment[] }> => send('GET', `${ADMIN}/deployments`),
  deployment: (id: string): Promise<Deployment & { manifest: Wire }> => send('GET', `${ADMIN}/deployments/${e(id)}`),
  activate: (id: string) => send('POST', `/api/pbvex/deployments/${e(id)}/activate`, { atomic: true }),
  rollback: (id: string) => send('POST', `/api/pbvex/deployments/${e(id)}/rollback`),

  tables: (): Promise<{ tables: Table[] }> => send('GET', `${ADMIN}/tables`),
  documents: (q: DocumentQuery, signal?: AbortSignal): Promise<{ documents: Doc[]; nextCursor: string | null }> => send('POST', `${ADMIN}/documents/query`, q, signal),
  document: (id: string, component: string): Promise<{ table: string; document: Doc }> => send('GET', `${ADMIN}/documents/${e(id)}${query({ component })}`),
  addDocument: (component: string, table: string, document: Record<string, Wire>): Promise<{ document: Doc }> => send('POST', `${ADMIN}/documents`, { component, table, document }),
  changeDocument: (id: string, component: string, set: Record<string, Wire>, unset: string[]): Promise<{ document: Doc }> => send('PATCH', `${ADMIN}/documents/${e(id)}`, { component, set, unset }),
  deleteDocuments: (component: string, ids: string[]): Promise<{ deleted: number }> => send('POST', `${ADMIN}/documents/delete`, { component, ids }),

  functions: (): Promise<{ deploymentId?: string; functions: Fn[] }> => send('GET', `${ADMIN}/functions`),
  run: (name: string, args: Wire, as?: { group: string; id: string }): Promise<RunResult> => send('POST', `${ADMIN}/functions/run`, { name, args, ...(as ? { as } : {}) }),

  logs: (q: { level?: string; function?: string; requestId?: string; search?: string; after?: number; before?: number; limit?: number }): Promise<Kept<'entries', LogEntry>> => send('GET', `${ADMIN}/logs${query(q)}`),
  runs: (q: { function?: string; outcome?: string; after?: number; before?: number; limit?: number }): Promise<Kept<'runs', Run>> => send('GET', `${ADMIN}/runs${query(q)}`),

  jobs: (q: { status?: string; limit?: number; cursor?: string | null }): Promise<{ total: number; items: Job[]; hasMore: boolean; nextCursor?: string }> => send('GET', `/api/pbvex/jobs${query(q)}`),
  job: (id: string): Promise<Job> => send('GET', `/api/pbvex/jobs/${e(id)}`),
  cancelJob: (id: string) => send('POST', `/api/pbvex/jobs/${e(id)}/cancel`),
  retryJob: (id: string) => send('POST', `/api/pbvex/jobs/${e(id)}/retry`),
  crons: (): Promise<{ on: boolean; crons: Cron[] }> => send('GET', `${ADMIN}/crons`),
  switchCrons: (on: boolean): Promise<{ on: boolean }> => send('POST', `${ADMIN}/crons/${on ? 'on' : 'off'}`),
  runCron: (name: string): Promise<{ jobId: string }> => send('POST', `${ADMIN}/crons/${e(name)}/run`),

  files: (q: { search?: string; type?: string; limit?: number; cursor?: string | null }): Promise<{ files: StoredFile[]; nextCursor: string | null; total: number; totalBytes: number }> => send('GET', `${ADMIN}/files${query(q)}`),
  fileLink: (id: string): Promise<{ path?: string; url?: string; expiresAt: string }> => send('POST', `${ADMIN}/files/${e(id)}/link`),
  deleteFile: (id: string) => send('DELETE', `${ADMIN}/files/${e(id)}`),

  groups: (): Promise<{ groups: Group[] }> => send('GET', `${ADMIN}/groups`),
  /** `null` brings back the server's own text. */
  changeTemplate: (group: string, kind: MailKind, to: { subject: string; body: string } | null): Promise<Group> => send('PATCH', `${ADMIN}/groups/${e(group)}`, { templates: { [kind]: to } }),
  /** What is left out stays as it is. */
  changeSettings: (group: string, settings: Partial<GroupSettings>): Promise<Group> => send('PATCH', `${ADMIN}/groups/${e(group)}`, { settings }),
  accounts: (q: { group: string; search?: string; limit?: number; cursor?: string | null }): Promise<{ accounts: Account[]; nextCursor: string | null; total: number }> => send('GET', `${ADMIN}/accounts${query(q)}`),
  addAccount: (group: string, body: Record<string, Wire>): Promise<Account> => send('POST', records(group), body),
  changeAccount: (group: string, id: string, body: Record<string, Wire>): Promise<Account> => send('PATCH', records(group, id), body),
  deleteAccount: (group: string, id: string) => send('DELETE', records(group, id)),
  endSessions: (group: string, id: string) => send('POST', `${ADMIN}/accounts/${e(group)}/${e(id)}/sign-out`),
  mail: (group: string, what: 'verification' | 'password-reset', email: string) => send('POST', `/api/collections/${e(group)}/request-${what}`, { email }),

  settings: (): Promise<Settings> => send('GET', `${ADMIN}/settings`),
};
