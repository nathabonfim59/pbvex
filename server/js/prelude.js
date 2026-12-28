// Runs before every bundle. It gives user code its globals and `ctx`, and turns each capability into
// one call to the server: __pbvexHost(op, payload). The server checks every call again, so nothing
// here is a security boundary.
(function () {
  const host = globalThis.__pbvexHost;
  const ask = (op, value) => JSON.parse(host(op, JSON.stringify(value === undefined ? null : value)));
  const fail = (message) => { throw new TypeError(message); };
  const dbFail = (message) => { throw new Error('database error: ' + message); };

  // --- wire values: JSON with {$integer} for bigint and {$bytes} for ArrayBuffer ---

  const MAX_DEPTH = 128, MAX_NODES = 16384, MAX_BYTES = 4194304, MAX_ENTRIES = 1024;
  const wireLimit = (what) => { throw new Error('wire ' + what + ' exceeds limit'); };

  function safeKey(k) {
    if (k === '' || k.length > 1024 || k[0] === '$' || k === '__proto__' || k === 'constructor' || k === 'prototype') return false;
    for (let i = 0; i < k.length; i++) {
      const c = k.charCodeAt(i);
      if (c < 0x20 || c > 0x7e) return false;
    }
    return true;
  }

  function encodeInteger(v) {
    if (v < -(2n ** 63n) || v > 2n ** 63n - 1n) throw new Error('bigint out of int64 range');
    let u = BigInt.asUintN(64, v);
    const bytes = new Uint8Array(8);
    for (let i = 0; i < 8; i++) { bytes[i] = Number(u & 255n); u >>= 8n; }
    return { $integer: host('b64', bytes) };
  }

  function decodeInteger(text) {
    const bytes = host('unb64', text);
    let u = 0n;
    for (let i = 7; i >= 0; i--) u = (u << 8n) | BigInt(bytes[i]);
    return BigInt.asIntN(64, u);
  }

  function encodeAt(v, depth, root, state) {
    if (depth > MAX_DEPTH) throw new Error('wire value depth exceeded');
    if (++state.nodes > MAX_NODES) wireLimit('node count');
    if (v === null) return null;
    switch (typeof v) {
      case 'undefined':
        if (root) return null;
        throw new Error('undefined is not a wire value');
      case 'boolean': return v;
      case 'string':
        state.bytes += v.length;
        if (state.bytes > MAX_BYTES) wireLimit('byte size');
        return v;
      case 'number':
        if (!Number.isFinite(v)) throw new Error('non-finite wire number');
        return v;
      case 'bigint': return encodeInteger(v);
      case 'object': break;
      default: throw new Error('unsupported wire value ' + typeof v);
    }
    if (state.seen.has(v)) throw new Error('cyclic wire value');
    state.seen.add(v);
    let out;
    if (Array.isArray(v)) {
      if (v.length > MAX_ENTRIES) wireLimit('array length');
      out = [];
      for (let i = 0; i < v.length; i++) {
        if (!Object.prototype.hasOwnProperty.call(v, i)) throw new Error('sparse wire array');
        out.push(encodeAt(v[i], depth + 1, false, state));
      }
    } else if (v instanceof ArrayBuffer) {
      state.bytes += Math.ceil(v.byteLength / 3) * 4;
      if (state.bytes > MAX_BYTES) wireLimit('byte size');
      out = { $bytes: host('b64', v) };
    } else {
      const proto = Object.getPrototypeOf(v);
      if (proto !== null && proto !== Object.prototype) throw new Error('unsupported object prototype');
      const keys = Object.keys(v);
      if (keys.length > MAX_ENTRIES) wireLimit('object field count');
      out = {};
      for (const k of keys) {
        if (!safeKey(k)) throw new Error('invalid wire field ' + JSON.stringify(k));
        state.bytes += k.length;
        if (state.bytes > MAX_BYTES) wireLimit('byte size');
        const x = v[k];
        if (x !== undefined) out[k] = encodeAt(x, depth + 1, false, state);
      }
    }
    state.seen.delete(v);
    return out;
  }
  const encode = (v) => encodeAt(v, 0, true, { nodes: 0, bytes: 0, seen: new Set() });

  function decode(v) {
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) {
      for (let i = 0; i < v.length; i++) v[i] = decode(v[i]);
      return v;
    }
    const keys = Object.keys(v);
    if (keys.length === 1) {
      if (keys[0] === '$integer') return decodeInteger(v.$integer);
      if (keys[0] === '$bytes') return host('unb64', v.$bytes).buffer;
    }
    for (const k of keys) v[k] = decode(v[k]);
    return v;
  }
  // Most values hold no bigint or bytes, and then the parsed JSON is already the value.
  function decodeText(text) {
    const v = JSON.parse(text);
    return text.includes('"$integer"') || text.includes('"$bytes"') ? decode(v) : v;
  }

  // --- application errors ---

  const appErrors = new WeakMap();
  const CATEGORIES = ['bad_request', 'unauthorized', 'forbidden', 'not_found', 'conflict'];
  function createApplicationError(category, data, hasData, prototype) {
    if (!CATEGORIES.includes(category)) return new Error('invalid application error category');
    const error = new Error('application error: ' + category);
    error.name = 'ApplicationError';
    error.category = category;
    error.data = data;
    if (prototype !== null && typeof prototype === 'object') Object.setPrototypeOf(error, prototype);
    appErrors.set(error, { category, data, hasData: !!hasData });
    return error;
  }

  // --- web globals ---

  const TOKEN = /^[A-Za-z0-9!#$%&'*+\-.^_`|~]{1,256}$/;
  const utf8Length = (s) => { let n = s.length; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); if (c > 0x7f) n += c > 0x7ff && (c < 0xd800 || c > 0xdfff) ? 2 : 1; } return n; };

  function normalizeBody(body) {
    if (body === undefined || body === null) return null;
    if (body instanceof Uint8Array) return body;
    if (body instanceof ArrayBuffer) return new Uint8Array(body);
    return new TextEncoder().encode(String(body));
  }

  const stores = new WeakMap();
  const storeOf = (h) => stores.get(h) || fail('Illegal invocation');
  function pair(name, value) {
    name = String(name).toLowerCase();
    value = String(value);
    if (!TOKEN.test(name)) fail('Invalid HTTP header name');
    if (utf8Length(value) > 8192 || /[\x00-\x08\x0a-\x1f\x7f]/.test(value)) fail('Invalid HTTP header value');
    return [name, value];
  }
  function checkBounds(store) {
    let count = 0, total = 0;
    for (const [name, values] of store) for (const v of values) { count++; total += name.length + utf8Length(v); }
    if (count > 100) fail('HTTP headers exceed count limit');
    if (total > 65536) fail('HTTP headers exceed aggregate size limit');
  }
  class Headers {
    constructor(init) {
      stores.set(this, new Map());
      if (init instanceof Headers) init.forEach((v, k) => this.append(k, v));
      else if (Array.isArray(init)) for (const p of init) this.append(p[0], p[1]);
      else if (init && typeof init === 'object') for (const k of Object.keys(init)) this.set(k, init[k]);
    }
    append(name, value) {
      [name, value] = pair(name, value);
      const store = storeOf(this), old = store.get(name);
      store.set(name, old ? old.concat(value) : [value]);
      try { checkBounds(store); } catch (e) { if (old) store.set(name, old); else store.delete(name); throw e; }
    }
    set(name, value) {
      [name, value] = pair(name, value);
      const store = storeOf(this), old = store.get(name);
      store.set(name, [value]);
      try { checkBounds(store); } catch (e) { if (old) store.set(name, old); else store.delete(name); throw e; }
    }
    get(name) { const v = storeOf(this).get(String(name).toLowerCase()); return v ? v[0] : null; }
    has(name) { return storeOf(this).has(String(name).toLowerCase()); }
    delete(name) { storeOf(this).delete(String(name).toLowerCase()); }
    forEach(fn, self) { for (const [k, values] of storeOf(this)) for (const v of values) fn.call(self, v, k, this); }
    entries() { const out = []; this.forEach((v, k) => out.push([k, v])); return out[Symbol.iterator](); }
    keys() { return [...storeOf(this).keys()][Symbol.iterator](); }
    values() { const out = []; this.forEach((v) => out.push(v)); return out[Symbol.iterator](); }
    [Symbol.iterator]() { return this.entries(); }
  }
  class Body {
    get headers() { return this._headers; }
    get body() { return this._body; }
    get bodyUsed() { return this._bodyUsed; }
    _consume() {
      if (this._bodyUsed) fail('Body has already been consumed');
      this._bodyUsed = true;
      return this._body || new Uint8Array(0);
    }
    text() { return Promise.resolve(new TextDecoder().decode(this._consume())); }
    json() { return this.text().then((t) => JSON.parse(t)); }
    arrayBuffer() { const b = this._consume(); return Promise.resolve(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }
  }
  class Request extends Body {
    constructor(input, init) {
      super();
      init = init || {};
      this._url = String(input);
      this._method = init.method ? String(init.method).toUpperCase() : 'GET';
      this._headers = new Headers(init.headers);
      this._body = this._method === 'GET' || this._method === 'HEAD' ? null : normalizeBody(init.body);
      this._bodyUsed = false;
    }
    get method() { return this._method; }
    get url() { return this._url; }
  }
  class Response extends Body {
    constructor(body, init) {
      super();
      init = init || {};
      this._status = init.status !== undefined ? init.status : 200;
      this._statusText = init.statusText !== undefined ? init.statusText : '';
      this._headers = new Headers(init.headers);
      this._body = [204, 205, 304].includes(this._status) ? null : normalizeBody(body);
      this._bodyUsed = false;
    }
    get status() { return this._status; }
    get statusText() { return this._statusText; }
    get ok() { return this._status >= 200 && this._status < 300; }
    get type() { return 'default'; }
    get url() { return ''; }
  }
  globalThis.Headers = Headers;
  globalThis.Request = Request;
  globalThis.Response = Response;

  // --- crypto.subtle: the hashes and HMAC of Web Crypto ---

  const ERROR_CODES = { SyntaxError: 12, InvalidAccessError: 15, NotSupportedError: 9 };
  class DOMException extends Error {
    constructor(message, name) {
      super(message === undefined ? '' : String(message));
      Object.defineProperty(this, 'name', { value: name === undefined ? 'Error' : String(name), configurable: true });
    }
    get code() { return Object.hasOwn(ERROR_CODES, this.name) ? ERROR_CODES[this.name] : 0; }
  }
  globalThis.DOMException = DOMException;

  const MAX_HASHED = 4194304;
  const HASHES = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
  const USAGES = ['encrypt', 'decrypt', 'sign', 'verify', 'deriveKey', 'deriveBits', 'wrapKey', 'unwrapKey'];
  const refuse = (name, message) => { throw new DOMException(message, name); };

  // The bytes of an ArrayBuffer or a view of one.
  function sourceBytes(v, what) {
    let b;
    if (v instanceof ArrayBuffer) b = new Uint8Array(v);
    else if (ArrayBuffer.isView(v)) b = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
    else fail(what + ' must be an ArrayBuffer or a view of one');
    if (b.byteLength > MAX_HASHED) refuse('OperationError', what + ' is larger than 4 MiB');
    return b;
  }
  // An algorithm is a name or an object with one, and names have no case.
  function algorithmOf(v, known) {
    const o = v !== null && (typeof v === 'object' || typeof v === 'function') ? v : { name: v };
    if (o === v && v.name === undefined) fail('the algorithm needs a name');
    const name = String(o.name), upper = name.toUpperCase();
    return { name: known.includes(upper) ? upper : refuse('NotSupportedError', 'the algorithm ' + JSON.stringify(name.slice(0, 100)) + ' is not supported here'), from: o };
  }

  const keys = new WeakMap();
  let making = false;
  class CryptoKey {
    constructor() { if (!making) fail('Illegal constructor'); }
    get type() { return keyOf(this).type; }
    get extractable() { return keyOf(this).extractable; }
    get algorithm() { return keyOf(this).algorithm; }
    get usages() { return keyOf(this).usages; }
    get [Symbol.toStringTag]() { return 'CryptoKey'; }
  }
  const keyOf = (k) => (k !== null && typeof k === 'object' && keys.get(k)) || fail('a CryptoKey is required');
  function usable(algorithm, key, usage) {
    const { name } = algorithmOf(algorithm, ['HMAC']), k = keyOf(key);
    if (k.name !== name) refuse('InvalidAccessError', 'the key is for another algorithm');
    if (!k.allowed.includes(usage)) refuse('InvalidAccessError', 'the key may not be used to ' + usage);
    return k;
  }
  const other = (what) => async function () { refuse('NotSupportedError', 'crypto.subtle.' + what + ' is not supported here'); };
  class SubtleCrypto {
    constructor() { if (!making) fail('Illegal constructor'); }
    async digest(...a) {
      if (a.length < 2) fail('digest requires an algorithm and data');
      const { name } = algorithmOf(a[0], HASHES);
      return host('digest', name, sourceBytes(a[1], 'the data')).buffer;
    }
    async importKey(...a) {
      if (a.length < 5) fail('importKey requires a format, a key, an algorithm, whether it is extractable, and usages');
      const format = String(a[0]);
      if (!['raw', 'spki', 'pkcs8', 'jwk'].includes(format)) fail('unknown key format');
      const { name, from } = algorithmOf(a[2], ['HMAC']);
      if (from.hash === undefined) fail('HMAC needs a hash');
      const hash = algorithmOf(from.hash, HASHES).name;
      let length;
      if (from.length !== undefined) {
        length = Math.trunc(Number(from.length));
        if (!(length >= 0 && length <= 4294967295)) fail('the length of the key is out of range');
      }
      if (a[4] === null || typeof a[4] !== 'object' || typeof a[4][Symbol.iterator] !== 'function') fail('the usages must be a list');
      const wanted = [...a[4]].map(String);
      if (wanted.some((u) => !USAGES.includes(u))) fail('unknown key usage');
      if (format !== 'raw') refuse('NotSupportedError', 'only raw keys are supported here');
      const data = sourceBytes(a[1], 'the key').slice();
      if (wanted.some((u) => u !== 'sign' && u !== 'verify')) refuse('SyntaxError', 'an HMAC key can only sign and verify');
      if (data.length === 0) refuse('DataError', 'the key is empty');
      if (length === undefined) length = data.length * 8;
      else if (length > data.length * 8 || length <= data.length * 8 - 8) refuse('DataError', 'the length does not fit the key');
      if (wanted.length === 0) refuse('SyntaxError', 'the key needs a usage');
      if (length % 8) data[data.length - 1] &= 0xff << (8 - (length % 8));
      const allowed = USAGES.filter((u) => wanted.includes(u));
      making = true;
      const key = new CryptoKey();
      making = false;
      // What the caller can see and change is apart from what is used.
      keys.set(key, { name, hash, data, allowed, type: 'secret', extractable: !!a[3], usages: [...allowed], algorithm: { name, length, hash: { name: hash } } });
      return key;
    }
    async sign(...a) {
      if (a.length < 3) fail('sign requires an algorithm, a key and data');
      const k = usable(a[0], a[1], 'sign');
      return host('hmac', k.hash, k.data, sourceBytes(a[2], 'the data')).buffer;
    }
    async verify(...a) {
      if (a.length < 4) fail('verify requires an algorithm, a key, a signature and data');
      const k = usable(a[0], a[1], 'verify');
      const signature = sourceBytes(a[2], 'the signature');
      return host('hmacVerify', k.hash, k.data, sourceBytes(a[3], 'the data'), signature) === 'true';
    }
    get [Symbol.toStringTag]() { return 'SubtleCrypto'; }
  }
  for (const what of ['encrypt', 'decrypt', 'generateKey', 'deriveKey', 'deriveBits', 'exportKey', 'wrapKey', 'unwrapKey']) {
    Object.defineProperty(SubtleCrypto.prototype, what, { value: other(what), writable: true, configurable: true });
  }
  making = true;
  Object.defineProperty(globalThis.crypto, 'subtle', { value: new SubtleCrypto(), enumerable: true, configurable: true });
  making = false;
  globalThis.CryptoKey = CryptoKey;
  globalThis.SubtleCrypto = SubtleCrypto;

  const show = (v) => {
    if (typeof v === 'string') return v;
    if (v instanceof Error) return v.stack || String(v);
    try { const t = JSON.stringify(v, (_, x) => (typeof x === 'bigint' ? x + 'n' : x)); return t === undefined ? String(v) : t; } catch (e) { return String(v); }
  };
  const print = (level) => (...args) => { host('console', JSON.stringify([level, args.map(show).join(' ')])); };
  globalThis.console = { log: print('info'), info: print('info'), debug: print('debug'), warn: print('warn'), error: print('error') };

  let timers = [], nextTimer = 1, clock = 0;
  const startTimer = (every) => (fn, ms, ...args) => {
    ms = Math.max(0, Number(ms) || 0);
    timers.push({ id: nextTimer, at: clock + ms, every: every ? Math.max(1, ms) : 0, fn, args });
    return nextTimer++;
  };
  const stopTimer = (id) => { timers = timers.filter((t) => t.id !== id); };
  globalThis.setTimeout = startTimer(false);
  globalThis.setInterval = startTimer(true);
  globalThis.setImmediate = (fn, ...args) => globalThis.setTimeout(fn, 0, ...args);
  globalThis.clearTimeout = globalThis.clearInterval = globalThis.clearImmediate = stopTimer;

  // Waits for a handler's result, firing timers whenever nothing else is left to run.
  async function settle(value) {
    let done = false;
    const p = Promise.resolve(value);
    p.then(() => { done = true; }, () => { done = true; });
    for (;;) {
      for (let i = 0; i < 64 && !done; i++) await null;
      if (done || timers.length === 0) return p;
      let next = timers[0];
      for (const t of timers) if (t.at < next.at) next = t;
      if (next.at > clock) { host('sleep', String(next.at - clock)); clock = next.at; }
      if (next.every) next.at += next.every; else stopTimer(next.id);
      next.fn(...next.args);
    }
  }

  // --- ctx.db ---

  const expressions = new WeakSet();
  const expression = (e) => { expressions.add(e); return e; };
  const literal = (v) => expression({ op: 'literal', value: encode(v) });
  const ARITY = { eq: 2, neq: 2, lt: 2, lte: 2, gt: 2, gte: 2, add: 2, sub: 2, mul: 2, div: 2, mod: 2, neg: 1, not: 1 };
  const filterBuilder = {
    field(...a) { if (a.length !== 1 || typeof a[0] !== 'string') dbFail('field requires a name'); return expression({ op: 'field', field: a[0] }); },
    literal(...a) { if (a.length !== 1) dbFail('literal requires a value'); if (a[0] === undefined) dbFail('literal requires a wire value'); return literal(a[0]); },
  };
  for (const op of [...Object.keys(ARITY), 'and', 'or']) {
    const logical = op === 'and' || op === 'or';
    filterBuilder[op] = (...args) => {
      if (logical ? args.length < 2 : args.length !== ARITY[op]) dbFail('invalid expression arity');
      return expression({ op, args: args.map((a) => {
        if (a !== null && typeof a === 'object' && expressions.has(a)) return a;
        if (logical || op === 'not') dbFail('boolean expression required');
        return literal(a);
      }) });
    };
  }

  function argumentPath(target) {
    const walk = (v, path, depth) => {
      if (v === target) return path;
      if (v === null || typeof v !== 'object' || depth > MAX_DEPTH) return null;
      for (const k of Object.keys(v)) { const found = walk(v[k], path.concat(k), depth + 1); if (found) return found; }
      return null;
    };
    return walk(currentArgs, [], 0);
  }

  function makeQuery(q) {
    const none = (name, args) => { if (args.length !== 0) dbFail(name + ' takes no arguments'); };
    const count = (n, message) => { if (!Number.isInteger(n) || n < 1 || n > 1024) dbFail(message); return n; };
    const run = (extra) => decodeText(host('query', JSON.stringify({ ...q, ...extra })));
    return {
      filter(...a) {
        if (a.length !== 1 || typeof a[0] !== 'function') dbFail('filter requires a function');
        const e = a[0](filterBuilder);
        if (e === null || typeof e !== 'object' || !expressions.has(e)) dbFail('invalid filter expression');
        host('checkFilter', JSON.stringify({ table: q.table, filter: e }));
        return makeQuery({ ...q, filter: q.filter ? { op: 'and', args: [q.filter, e] } : e });
      },
      withIndex(...a) {
        if (a.length !== 1 && a.length !== 2) dbFail('withIndex requires a name and optional callback');
        if (q.index) dbFail('index already selected');
        if (typeof a[0] !== 'string') dbFail('invalid index');
        const index = { name: a[0] };
        if (a.length === 2) {
          if (typeof a[1] !== 'function') dbFail('withIndex callback must be a function');
          index.range = [];
          const b = {};
          for (const op of ['eq', 'lt', 'lte', 'gt', 'gte']) {
            b[op] = (...x) => {
              if (x.length !== 2) dbFail('invalid index expression');
              if (typeof x[0] !== 'string') dbFail('invalid index field');
              if (x[1] === undefined) dbFail('invalid index value');
              index.range.push({ op, field: x[0], value: encode(x[1]) });
              return b;
            };
          }
          a[1](b);
        }
        host('checkIndex', JSON.stringify({ table: q.table, index }));
        return makeQuery({ ...q, index });
      },
      // Says that no index is meant to be used, which is also what happens without it.
      fullTableScan(...a) {
        none('fullTableScan', a);
        if (q.index) dbFail('index already selected');
        return makeQuery(q);
      },
      order(...a) {
        if (a.length !== 1) dbFail('order requires a direction');
        if (q.order) dbFail('order already selected');
        if (a[0] !== 'asc' && a[0] !== 'desc') dbFail('invalid order');
        return makeQuery({ ...q, order: a[0] });
      },
      collect(...a) { none('collect', a); return run({ take: 'all' }); },
      take(...a) { if (a.length !== 1) dbFail('take requires a positive limit'); return run({ take: count(a[0], 'invalid take limit') }); },
      first(...a) { none('first', a); const r = run({ take: 1 }); return r.length ? r[0] : null; },
      unique(...a) {
        none('unique', a);
        const r = run({ take: 2 });
        if (r.length > 1) dbFail('unique query returned more than one document');
        return r.length ? r[0] : null;
      },
      paginate(...a) {
        if (a.length !== 1) dbFail('paginate requires options');
        const o = a[0];
        if (o === null || typeof o !== 'object' || Array.isArray(o) || Object.getPrototypeOf(o) !== Object.prototype) dbFail('invalid pagination options');
        const keys = Object.getOwnPropertyNames(o);
        if (Object.getOwnPropertySymbols(o).length || keys.length < 1 || keys.length > 2 || keys.some((k) => k !== 'numItems' && k !== 'cursor')) dbFail('invalid pagination options');
        const page = { size: count(o.numItems, 'invalid page size'), cursor: null, path: null };
        if (keys.includes('cursor') && o.cursor !== null) {
          if (typeof o.cursor !== 'string' || o.cursor === '') dbFail('invalid cursor');
          page.cursor = o.cursor;
          page.path = argumentPath(o);
        }
        return run({ page });
      },
    };
  }

  const text = (v, what) => (typeof v === 'string' ? v : dbFail(what + ' must be a string'));
  const documentOf = (v) => { const w = encode(v); if (w === null || typeof w !== 'object' || Array.isArray(w)) dbFail('document must be an object'); return w; };
  function makeDb(writable) {
    const db = {
      get(...a) { if (a.length !== 1) dbFail('get requires an id'); return decodeText(host('get', JSON.stringify(text(a[0], 'id')))); },
      normalizeId(...a) { if (a.length !== 2) dbFail('normalizeId requires table and id'); return ask('normalizeId', [text(a[0], 'table'), text(a[1], 'id')]); },
      query(...a) { if (a.length !== 1) dbFail('query requires a table'); ask('checkTable', text(a[0], 'table')); return makeQuery({ table: a[0] }); },
    };
    if (writable) {
      db.insert = (...a) => { if (a.length !== 2) dbFail('insert requires table and value'); return ask('insert', [text(a[0], 'table'), documentOf(a[1])]); };
      const update = (op) => (...a) => { if (a.length !== 2) dbFail('update requires id and value'); ask(op, [text(a[0], 'id'), documentOf(a[1])]); };
      db.patch = update('patch');
      db.replace = update('replace');
      db.delete = (...a) => { if (a.length !== 1) dbFail('delete requires id'); ask('delete', text(a[0], 'id')); };
    }
    return db;
  }

  // --- ctx.scheduler, ctx.run*, ctx.storage, ctx.email, ctx.http ---

  function functionName(ref) {
    if (typeof ref === 'string') return ref;
    if (ref !== null && typeof ref === 'object') {
      if (typeof ref._name === 'string') return ref._name;
      if (typeof ref._path === 'string') return ref._path;
    }
    return String(ref);
  }
  function makeScheduler() {
    const schedule = (what, unit) => (...a) => {
      if (a.length < 2 || a.length > 3) fail(what + ': expected 2 or 3 arguments');
      if (a[0] === undefined || a[0] === null) fail(what + ': ' + unit + ' required');
      const when = a[0] instanceof Date ? a[0].getTime() : Number(a[0]);
      if (!Number.isInteger(when)) fail(what + ': ' + unit + ' must be an integer');
      if (what === 'runAfter' && when < 0) fail('runAfter: delayMs must be non-negative');
      if (what === 'runAfter' && when > 157680000000) fail('runAfter: delayMs out of range');
      const ref = a[1];
      if (ref === undefined || ref === null) fail('function reference required');
      if (typeof ref !== 'object') fail('function reference must be an object');
      return ask('schedule', { what, when, path: ref._path, type: ref._type, visibility: ref._visibility, args: a[2] === undefined ? {} : encode(a[2]) });
    };
    return {
      runAfter: schedule('runAfter', 'delayMs'),
      runAt: schedule('runAt', 'timestamp'),
      cancel(...a) { if (a.length !== 1) fail('cancel: expected 1 argument'); ask('cancelJob', String(a[0])); },
    };
  }
  function nested(type) {
    return (ref, args) => {
      if (type === '' && (ref === undefined || ref === null)) fail('function reference is not registered');
      const name = functionName(ref);
      if (name === '') fail('function name is required');
      let wire;
      try { wire = encode(args); } catch (e) { fail('invalid nested function arguments: ' + e.message); }
      const out = JSON.parse(host('run', JSON.stringify({ name, type, args: wire })));
      if (out.app) throw createApplicationError(out.app.category, decode(out.app.data), out.app.hasData, null);
      return Promise.resolve(decode(out.value));
    };
  }
  const promised = (fn) => (...a) => { try { return Promise.resolve(fn(...a)); } catch (e) { return Promise.reject(e); } };
  const bytesOf = (v) => (v instanceof ArrayBuffer ? new Uint8Array(v) : v instanceof Uint8Array ? v : null);

  function sendHttp(options) {
    if (options === null || typeof options !== 'object') throw new Error('http.send expects an options object');
    const o = { ...options };
    if (o.body !== undefined && o.body !== null && typeof o.body !== 'string') {
      const b = bytesOf(o.body);
      if (!b) throw new Error('http.send body must be a string, Uint8Array, or ArrayBuffer');
      o.body = { base64: host('b64', b) };
    }
    const r = ask('http', o);
    r.body = host('unb64', r.body);
    r.json = null;
    if (r.body.length) { try { r.json = JSON.parse(new TextDecoder().decode(r.body)); } catch (e) { r.json = null; } }
    return r;
  }

  // --- registration and running ---

  const functions = new Map(), migrations = new Map();
  let currentArgs;
  globalThis.__pbvex = {
    registerFunction(descriptor, handler) {
      if (descriptor === null || typeof descriptor !== 'object') throw new Error('descriptor must be an object');
      if (typeof handler !== 'function') throw new Error('handler for "' + descriptor.name + '" is not a function');
      if (functions.has(descriptor.name)) throw new Error('duplicate registration for "' + descriptor.name + '"');
      functions.set(descriptor.name, { descriptor, handler });
    },
    registerMigration(descriptor, up, down) {
      if (descriptor === null || typeof descriptor !== 'object') throw new Error('migration descriptor must be an exact object');
      if (typeof up !== 'function' || typeof down !== 'function') throw new Error('migration handlers must be functions');
      if (migrations.has(descriptor.id)) throw new Error('duplicate migration registration');
      migrations.set(descriptor.id, { descriptor, up, down });
    },
    createApplicationError,
  };

  async function invoke(inv) {
    const entry = functions.get(inv.name);
    if (!entry) throw new Error('function "' + inv.name + '" not registered');
    const ctx = {};
    const type = inv.type, acts = type === 'action' || type === 'httpAction';
    if (inv.component) {
      ctx.args = inv.component.args === undefined ? undefined : decode(inv.component.args);
      ctx.env = inv.component.env;
    }
    if (!acts) ctx.db = makeDb(type === 'mutation');
    ctx.auth = {
      getUserIdentity: () => Promise.resolve(inv.identity),
      accountExists: promised((id) => { if (typeof id !== 'string') throw new Error('accountExists expects a tokenIdentifier'); return ask('accountExists', id); }),
    };
    installStorage(ctx, type);
    if (type !== 'query') ctx.scheduler = makeScheduler();
    if (acts) {
      ctx.email = { send: promised((o) => { ask('email', o === undefined ? null : o); }) };
      ctx.http = { send: promised(sendHttp) };
      ctx.run = nested('');
      ctx.runQuery = nested('query');
      ctx.runMutation = nested('mutation');
      ctx.runAction = nested('action');
    }
    if (inv.http) {
      const init = { method: inv.http.method, headers: inv.http.headers };
      const body = host('httpBody', '');
      if (body.length) init.body = body;
      return httpResult(await settle(entry.handler(ctx, new Request(inv.http.url, init))));
    }
    currentArgs = decode(inv.args);
    if (currentArgs === null) currentArgs = undefined;
    return { value: encode(await settle(entry.handler(ctx, currentArgs))) };
  }

  function httpResult(r) {
    if (r === null || typeof r !== 'object' || r.status === undefined) throw new Error('httpAction handler must return a Response object');
    const status = Math.trunc(Number(r.status));
    if (!(status >= 100 && status <= 599)) throw new Error('invalid HTTP response status: ' + status);
    if (!(r.headers instanceof Headers)) throw new Error('httpAction response has invalid headers');
    if (r.bodyUsed) throw new Error('httpAction response body has already been consumed');
    const body = r.body === null || r.body === undefined ? new Uint8Array(0) : bytesOf(r.body);
    if (!body) throw new Error('httpAction response body is not a byte array');
    host('httpReply', body);
    return { status, headers: [...r.headers.entries()] };
  }

  function migrate(inv) {
    const entry = migrations.get(inv.migration);
    if (!entry) throw new Error('migration is not registered');
    const ctx = {
      migrationId: inv.migration,
      activationTime: inv.time,
      fail(message) { const e = new Error(String(message).slice(0, 1024)); e.migration = true; throw e; },
    };
    const out = entry[inv.direction](decode(inv.document), ctx);
    if (out instanceof Promise) throw new Error('migration handler must be synchronous');
    const value = out === null || out === undefined ? null : encode(out);
    if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('migration output must be an object');
    return { value };
  }

  function installStorage(ctx, type) {
    const id = (v) => (v === undefined || v === null ? '' : String(v));
    ctx.storage = {
      getUrl: promised((v, options) => {
        if (id(v) === '') return null;
        let mode = 'identity';
        if (options !== undefined) {
          if (options === null || typeof options !== 'object' || Array.isArray(options)) throw new Error('storage getUrl options must be an object');
          const keys = Object.keys(options);
          if (keys.length !== 1 || keys[0] !== 'mode') throw new Error('storage getUrl options only support mode');
          mode = options.mode;
          if (!['identity', 'capability', 'public'].includes(mode)) throw new Error('storage getUrl mode must be identity, capability, or public');
        }
        return ask('storageUrl', [id(v), mode]);
      }),
      getMetadata: promised((v) => ask('storageMetadata', id(v))),
    };
    if (type === 'query') return;
    ctx.storage.generateUploadUrl = promised((options) => {
      if (options === undefined) return ask('storageUpload', null);
      if (options === null || typeof options !== 'object' || Object.keys(options).length !== 2) throw new Error('generateUploadUrl options must contain table and field');
      if (typeof options.table !== 'string' || typeof options.field !== 'string' || !options.table || !options.field) throw new Error('generateUploadUrl table and field must be strings');
      return ask('storageUpload', [options.table, options.field]);
    });
    ctx.storage.delete = promised((v) => { ask('storageDelete', id(v)); });
  }

  globalThis.__pbvexRun = async function () {
    try {
      const inv = ask('begin', null);
      if (inv.mode === 'verify') return JSON.stringify({ functions: [...functions.values()].map((f) => f.descriptor), migrations: [...migrations.values()].map((m) => m.descriptor) });
      if (inv.mode === 'migrate') return JSON.stringify(migrate(inv));
      return JSON.stringify(await invoke(inv));
    } catch (e) {
      const app = e !== null && typeof e === 'object' ? appErrors.get(e) : undefined;
      if (app) {
        try { return JSON.stringify({ app: { category: app.category, hasData: app.hasData, data: app.hasData ? encode(app.data) : null } }); } catch (bad) { e = bad; }
      }
      return JSON.stringify({ error: show(e) });
    }
  };
})();
