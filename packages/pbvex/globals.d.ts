/**
 * The globals that functions have besides those of JavaScript itself, for `"types": ["pbvex/globals"]` in
 * pbvex/tsconfig.json. Functions run in an engine inside the server, not in a browser and not in Node.js, so
 * what isn't here, such as `fetch` and `process`, isn't there either.
 */
import type * as server from './dist/runtime/server.js';

declare global {
  interface Headers extends server.Headers {}
  var Headers: typeof server.Headers;
  interface Request extends server.Request {}
  var Request: typeof server.Request;
  interface Response extends server.Response {}
  var Response: typeof server.Response;

  interface URL {
    href: string;
    protocol: string;
    username: string;
    password: string;
    host: string;
    hostname: string;
    port: string;
    pathname: string;
    search: string;
    hash: string;
    readonly origin: string;
    readonly searchParams: URLSearchParams;
    toString(): string;
    toJSON(): string;
  }
  var URL: {
    new (url: string | URL, base?: string | URL): URL;
    prototype: URL;
    canParse(url: string | URL, base?: string | URL): boolean;
    parse(url: string | URL, base?: string | URL): URL | null;
  };

  interface URLSearchParams {
    readonly size: number;
    append(name: string, value: string): void;
    delete(name: string, value?: string): void;
    get(name: string): string | null;
    getAll(name: string): string[];
    has(name: string, value?: string): boolean;
    set(name: string, value: string): void;
    sort(): void;
    toString(): string;
    forEach(callback: (value: string, name: string, params: URLSearchParams) => void, thisArg?: any): void;
    entries(): IterableIterator<[string, string]>;
    keys(): IterableIterator<string>;
    values(): IterableIterator<string>;
    [Symbol.iterator](): IterableIterator<[string, string]>;
  }
  var URLSearchParams: {
    new (init?: string | string[][] | Record<string, string> | URLSearchParams): URLSearchParams;
    prototype: URLSearchParams;
  };

  interface TextEncoder {
    readonly encoding: 'utf-8';
    encode(input?: string): Uint8Array<ArrayBuffer>;
    encodeInto(source: string, destination: Uint8Array): { read: number; written: number };
  }
  var TextEncoder: { new (): TextEncoder; prototype: TextEncoder };

  /** It reads UTF-8 only. */
  interface TextDecoder {
    readonly encoding: 'utf-8';
    readonly fatal: boolean;
    readonly ignoreBOM: boolean;
    decode(input?: ArrayBuffer | ArrayBufferView, options?: { stream?: boolean }): string;
  }
  var TextDecoder: {
    new (label?: 'utf-8' | 'utf8', options?: { fatal?: boolean; ignoreBOM?: boolean }): TextDecoder;
    prototype: TextDecoder;
  };

  /** A key that `crypto.subtle.importKey` made. */
  interface CryptoKey {
    readonly type: 'secret';
    readonly extractable: boolean;
    readonly algorithm: { name: 'HMAC'; hash: { name: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512' }; length: number };
    readonly usages: ('sign' | 'verify')[];
  }
  var CryptoKey: { prototype: CryptoKey };

  /**
   * The hashes and HMAC of Web Crypto. Everything else in it fails with a `NotSupportedError`. One call takes up to
   * 4 MiB of data.
   */
  interface SubtleCrypto {
    digest(algorithm: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512' | { name: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512' }, data: ArrayBuffer | ArrayBufferView): Promise<ArrayBuffer>;
    importKey(
      format: 'raw',
      key: ArrayBuffer | ArrayBufferView,
      algorithm: { name: 'HMAC'; hash: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512' | { name: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512' }; length?: number },
      extractable: boolean,
      usages: readonly ('sign' | 'verify')[],
    ): Promise<CryptoKey>;
    sign(algorithm: 'HMAC' | { name: 'HMAC' }, key: CryptoKey, data: ArrayBuffer | ArrayBufferView): Promise<ArrayBuffer>;
    /** Takes as long for a signature that is almost right as for one that is all wrong. */
    verify(algorithm: 'HMAC' | { name: 'HMAC' }, key: CryptoKey, signature: ArrayBuffer | ArrayBufferView, data: ArrayBuffer | ArrayBufferView): Promise<boolean>;
  }
  var SubtleCrypto: { prototype: SubtleCrypto };

  /** What `crypto.subtle` throws. Its `name` tells what went wrong. */
  interface DOMException extends Error {
    readonly code: number;
  }
  var DOMException: { new (message?: string, name?: string): DOMException; prototype: DOMException };

  var crypto: {
    readonly subtle: SubtleCrypto;
    randomUUID(): `${string}-${string}-${string}-${string}-${string}`;
    getRandomValues<T extends Int8Array | Uint8Array | Uint8ClampedArray | Int16Array | Uint16Array | Int32Array | Uint32Array | BigInt64Array | BigUint64Array>(array: T): T;
  };

  /** Writes to the log of the server, which the dashboard shows. */
  var console: Record<'log' | 'info' | 'debug' | 'warn' | 'error', (...values: unknown[]) => void>;

  function atob(data: string): string;
  function btoa(data: string): string;
  function structuredClone<T>(value: T): T;
  function setTimeout<Args extends unknown[]>(callback: (...args: Args) => void, ms?: number, ...args: Args): number;
  function setInterval<Args extends unknown[]>(callback: (...args: Args) => void, ms?: number, ...args: Args): number;
  function clearTimeout(timer?: number): void;
  function clearInterval(timer?: number): void;
}
