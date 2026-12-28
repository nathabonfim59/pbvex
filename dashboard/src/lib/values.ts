/** Documents, arguments and results as they travel: JSON, with `{"$integer"}` for a bigint and `{"$bytes"}` for binary data. */
export type Wire = null | boolean | number | string | Wire[] | { [key: string]: Wire };
/** A validator, as the manifest describes it. */
export type Validator = { type: string; [key: string]: any };
export type Fields = Record<string, Validator>;

const MIN = -(2n ** 63n);
const MAX = 2n ** 63n - 1n;

function special(v: unknown, name: string): string | undefined {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return;
  const keys = Object.keys(v);
  const text = (v as Record<string, unknown>)[name];
  return keys.length === 1 && typeof text === 'string' ? text : undefined;
}

export function readInteger(v: unknown): bigint | undefined {
  const text = special(v, '$integer');
  if (text === undefined) return;
  let u = 0n;
  try {
    const bytes = atob(text);
    if (bytes.length !== 8) return;
    for (let i = 7; i >= 0; i--) u = (u << 8n) | BigInt(bytes.charCodeAt(i));
  } catch { return; }
  return BigInt.asIntN(64, u);
}

export function writeInteger(n: bigint): Wire {
  if (n < MIN || n > MAX) throw new Error('It doesn’t fit in 64 bits.');
  let u = BigInt.asUintN(64, n);
  let bytes = '';
  for (let i = 0; i < 8; i++) { bytes += String.fromCharCode(Number(u & 255n)); u >>= 8n; }
  return { $integer: btoa(bytes) };
}

export function bytesLength(v: unknown): number | undefined {
  const text = special(v, '$bytes');
  if (text === undefined) return;
  return (text.length / 4) * 3 - (text.endsWith('==') ? 2 : text.endsWith('=') ? 1 : 0);
}

/** One line for a table cell. */
export function brief(v: Wire | undefined, max = 120): string {
  if (v === undefined) return '';
  let text: string;
  if (typeof v === 'string') text = v.slice(0, max + 1).replace(/\s+/g, ' ');
  else {
    const n = readInteger(v);
    const size = bytesLength(v);
    text = n !== undefined ? String(n) : size !== undefined ? `${size} bytes` : plain(v);
  }
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** JSON on one line, with integers and bytes in a readable form. */
function plain(v: Wire): string {
  const n = readInteger(v);
  if (n !== undefined) return `${n}n`;
  const size = bytesLength(v);
  if (size !== undefined) return `<${size} bytes>`;
  if (Array.isArray(v)) return `[${v.map(plain).join(', ')}]`;
  if (typeof v === 'object' && v !== null) return `{${Object.entries(v).map(([k, x]) => `${k}: ${plain(x)}`).join(', ')}}`;
  return JSON.stringify(v);
}

/** The table that a document id belongs to. The id says it itself. */
export function idTable(v: unknown): string | undefined {
  if (typeof v !== 'string' || !/^pbv[12]\.\d+\./.test(v)) return;
  try {
    const table = JSON.parse(atob(v.split('.')[2]!.replace(/-/g, '+').replace(/_/g, '/'))).t;
    return typeof table === 'string' ? table : undefined;
  } catch { return; }
}

/** The end of an id, which tells ids of one table apart. */
export function shortId(id: string): string {
  try { return JSON.parse(atob(id.split('.')[2]!.replace(/-/g, '+').replace(/_/g, '/'))).r as string; } catch { return id.slice(-15); }
}

/** A validator in the words of the code that declared it. */
export function typeText(v: Validator | null | undefined, depth = 0): string {
  if (!v) return 'any';
  if (depth > 6) return '…';
  const inner = (x: Validator) => typeText(x, depth + 1);
  switch (v.type) {
    case 'optional': return inner(v.validator);
    case 'defaulted': return `${inner(v.validator)} = ${brief(v.defaultValue, 40)}`;
    case 'literal': return typeof v.value === 'string' ? JSON.stringify(v.value) : brief(v.value);
    case 'union': return (v.validators as Validator[]).map(inner).join(' | ');
    case 'array': { const t = inner(v.item); return t.includes(' | ') ? `(${t})[]` : `${t}[]`; }
    case 'object': return !v.shape ? 'object' : !Object.keys(v.shape).length ? '{}' : `{ ${Object.entries(v.shape as Fields).map(([k, x]) => `${k}${x.type === 'optional' ? '?' : ''}: ${inner(x)}`).join(', ')} }`;
    case 'record': return `record<${inner(v.key)}, ${inner(v.value)}>`;
    case 'id': return `id of ${v.tableName}`;
    case 'recursive': case 'ref': return v.name;
    case 'float64': return 'number';
    default: return v.type;
  }
}

export type Editor =
  | { kind: 'text' | 'number' | 'integer' | 'boolean' | 'id' | 'image' | 'json'; optional: boolean; nullable: boolean; table?: string }
  | { kind: 'choice'; optional: boolean; nullable: boolean; choices: Wire[] };

/** Which input a field gets. What has no input of its own is edited as JSON. */
export function editorOf(v: Validator): Editor {
  let optional = false;
  let nullable = false;
  while (v.type === 'optional' || v.type === 'defaulted') { if (v.type === 'optional') optional = true; v = v.validator; }
  if (v.type === 'union') {
    let parts = v.validators as Validator[];
    if (parts.some((p) => p.type === 'null')) { nullable = true; parts = parts.filter((p) => p.type !== 'null'); }
    if (parts.length && parts.every((p) => p.type === 'literal')) return { kind: 'choice', optional, nullable, choices: parts.map((p) => p.value) };
    if (parts.length !== 1) return { kind: 'json', optional, nullable: false };
    v = parts[0]!;
  }
  const kinds: Record<string, 'text' | 'number' | 'integer' | 'boolean' | 'image'> = { string: 'text', number: 'number', float64: 'number', int64: 'integer', boolean: 'boolean', image: 'image' };
  if (v.type === 'literal') return { kind: 'choice', optional, nullable, choices: [v.value] };
  if (v.type === 'id') return { kind: 'id', optional, nullable, table: v.tableName };
  return kinds[v.type] ? { kind: kinds[v.type]!, optional, nullable } : { kind: 'json', optional, nullable: false };
}

/** A value as the text of its input. */
export function toText(e: Editor, v: Wire | undefined): string {
  if (v === undefined) return '';
  if (e.kind === 'json' || e.kind === 'choice') return JSON.stringify(v, null, e.kind === 'json' ? 2 : 0);
  if (e.kind === 'integer') return String(readInteger(v) ?? '');
  return String(v);
}

/** The value that the text of an input stands for. Throws what is wrong with it. */
export function fromText(e: Editor, text: string): Wire {
  if (e.kind === 'text' || e.kind === 'id' || e.kind === 'image') return text;
  if (e.kind === 'boolean') return text === 'true';
  if (e.kind === 'number') {
    const n = Number(text);
    if (text.trim() === '' || !Number.isFinite(n)) throw new Error('It must be a number.');
    return n;
  }
  if (e.kind === 'integer') {
    if (!/^\s*-?\d+\s*$/.test(text)) throw new Error('It must be a whole number.');
    return writeInteger(BigInt(text.trim()));
  }
  return parseJson(text);
}

export function parseJson(text: string): Wire {
  if (text.trim() === '') throw new Error('It is empty.');
  try { return JSON.parse(text); } catch (e) { throw new Error(`This isn’t JSON: ${(e as Error).message}`); }
}

/** Something to start from when the arguments of a function are typed in. */
export function example(v: Validator | null | undefined, depth = 0): Wire {
  if (!v || depth > 5) return null;
  switch (v.type) {
    case 'optional': return example(v.validator, depth);
    case 'defaulted': return v.defaultValue;
    case 'string': case 'id': case 'image': return '';
    case 'number': case 'float64': return 0;
    case 'int64': return writeInteger(0n);
    case 'bytes': return { $bytes: '' };
    case 'boolean': return false;
    case 'literal': return v.value;
    case 'union': return example(v.validators[0], depth + 1);
    case 'array': return [];
    case 'object': return Object.fromEntries(Object.entries((v.shape ?? {}) as Fields).filter(([, x]) => x.type !== 'optional').map(([k, x]) => [k, example(x, depth + 1)]));
    case 'record': return {};
    case 'recursive': return example(v.validator, depth + 1);
    default: return null;
  }
}

/** A field that a filter can compare: its path, such as `meta.size`, and what it holds. */
export type Comparable = { path: string; editor: Editor; ranged: boolean };

export function comparables(fields: Fields, prefix = '', depth = 0): Comparable[] {
  const out: Comparable[] = [];
  for (const [name, given] of Object.entries(fields)) {
    let v = given;
    while (v.type === 'optional' || v.type === 'defaulted') v = v.validator;
    if (v.type === 'object' && v.shape && depth < 4) { out.push(...comparables(v.shape, `${prefix}${name}.`, depth + 1)); continue; }
    const editor = editorOf(given);
    if (['array', 'object', 'record', 'any', 'recursive', 'ref', 'bytes'].includes(v.type)) continue;
    out.push({ path: prefix + name, editor, ranged: ['text', 'number', 'integer'].includes(editor.kind) });
  }
  return out;
}

export const same = (a: Wire | undefined, b: Wire | undefined): boolean => sorted(a) === sorted(b);
const sorted = (v: Wire | undefined): string | undefined =>
  JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
