import assert from 'node:assert/strict';
import { test } from 'node:test';
import { brief, bytesLength, comparables, editorOf, example, fromText, idTable, readInteger, same, shortId, toText, typeText, writeInteger, type Validator } from '../src/lib/values.ts';
import { bytes, clock, duration, exact, happened, many } from '../src/lib/format.ts';

const s: Validator = { type: 'string' }, n: Validator = { type: 'number' }, nil: Validator = { type: 'null' };
const opt = (validator: Validator): Validator => ({ type: 'optional', validator });
const lit = (value: unknown): Validator => ({ type: 'literal', value });
const union = (...validators: Validator[]): Validator => ({ type: 'union', validators });

test('integers keep every bit', () => {
  for (const x of [0n, 1n, -1n, 255n, 9007199254740993n, 2n ** 63n - 1n, -(2n ** 63n)]) assert.equal(readInteger(writeInteger(x)), x);
  // Little endian, as the runtime writes them.
  assert.deepEqual(writeInteger(1n), { $integer: 'AQAAAAAAAAA=' });
  assert.throws(() => writeInteger(2n ** 63n));
  assert.equal(readInteger({ $integer: 'AQ==' }), undefined);
  assert.equal(readInteger({ $integer: 'AQAAAAAAAAA=', more: 1 }), undefined);
  assert.equal(readInteger('AQAAAAAAAAA='), undefined);
});

test('the size of bytes', () => {
  for (const size of [0, 1, 2, 3, 20]) assert.equal(bytesLength({ $bytes: Buffer.alloc(size).toString('base64') }), size);
});

test('a cell shows any value on one line', () => {
  assert.equal(brief('a\n b'), 'a b');
  assert.equal(brief('x'.repeat(200)).length, 121);
  assert.equal(brief(writeInteger(-5n)), '-5');
  assert.equal(brief({ a: [1, null, writeInteger(2n)], b: { $bytes: 'AAAA' } }), '{a: [1, null, 2n], b: <3 bytes>}');
  assert.equal(brief(undefined), '');
});

test('an id says which table it is of', () => {
  const id = `pbv2.1.${Buffer.from(JSON.stringify({ v: 2, k: 1, n: 'root', t: 'tasks', r: 'abcdefghijklmno' })).toString('base64url')}.${Buffer.alloc(32).toString('base64url')}`;
  assert.equal(idTable(id), 'tasks');
  assert.equal(shortId(id), 'abcdefghijklmno');
  for (const x of ['pbv2.1.!!.x', 'pbv2.1.e30.x', 'hello', '', null, 3]) assert.equal(idTable(x), undefined);
});

test('which input a field gets', () => {
  assert.deepEqual(editorOf(opt(s)), { kind: 'text', optional: true, nullable: false });
  assert.deepEqual(editorOf(union(n, nil)), { kind: 'number', optional: false, nullable: true });
  assert.deepEqual(editorOf(union(lit('a'), lit('b'), nil)), { kind: 'choice', optional: false, nullable: true, choices: ['a', 'b'] });
  assert.equal(editorOf(union(n, s)).kind, 'json');
  assert.equal(editorOf({ type: 'defaulted', validator: { type: 'boolean' }, defaultValue: false }).kind, 'boolean');
  assert.equal(editorOf({ type: 'float64' }).kind, 'number');
  assert.equal(editorOf({ type: 'any' }).kind, 'json');
});

test('what is typed becomes the value, and back', () => {
  const round = (v: Validator, value: any) => assert.deepEqual(fromText(editorOf(v), toText(editorOf(v), value)), value);
  round(s, ' two  spaces\n');
  round(n, -1.5e-7);
  round({ type: 'int64' }, writeInteger(9007199254740993n));
  round({ type: 'boolean' }, true);
  round(union(lit('a'), lit(1)), 1);
  round({ type: 'any' }, { a: [null, 'x'] });
  for (const [v, text] of [[n, ''], [n, '1e999'], [n, 'x'], [{ type: 'int64' }, '1.5'], [{ type: 'int64' }, '9223372036854775808'], [{ type: 'any' }, '{a}'], [{ type: 'any' }, '']] as [Validator, string][]) assert.throws(() => fromText(editorOf(v), text), Error, `${v.type} ${text}`);
});

test('values are compared whatever the order of their fields', () => {
  assert.ok(same({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 }));
  assert.ok(!same([1, 2], [2, 1]));
  assert.ok(!same(undefined, null));
});

test('types in words', () => {
  assert.equal(typeText({ type: 'object', shape: { a: opt(s), b: { type: 'array', item: union(n, nil) } } }), '{ a?: string, b: (number | null)[] }');
  assert.equal(typeText({ type: 'object', shape: {} }), '{}');
  assert.equal(typeText({ type: 'id', tableName: 'tasks' }), 'id of tasks');
  assert.equal(typeText({ type: 'recursive', name: 'Tree', validator: s }), 'Tree');
  assert.equal(typeText(null), 'any');
});

test('arguments to start from', () => {
  assert.deepEqual(example({ type: 'object', shape: { a: s, b: opt(n), c: { type: 'defaulted', validator: n, defaultValue: 5 }, d: union(lit('x'), nil) } }), { a: '', c: 5, d: 'x' });
});

test('what a filter can compare', () => {
  const found = comparables({ a: s, m: opt({ type: 'object', shape: { b: n, c: { type: 'bytes' } } }), t: { type: 'array', item: s }, d: { type: 'boolean' } });
  assert.deepEqual(found.map((c) => [c.path, c.ranged]), [['a', true], ['m.b', true], ['d', false]]);
});

test('numbers and times for people', () => {
  assert.deepEqual([0, 1023, 1536, 5242880].map(bytes), ['0 B', '1023 B', '1.5 KB', '5 MB']);
  assert.deepEqual([4, 1500, 900_000, 5_400_000, 3 * 86_400_000].map(duration), ['4 ms', '1.5 s', '15 min', '1 h 30 min', '3 days']);
  assert.equal(many(1, 'file'), '1 file');
  assert.equal(many(1200, 'file'), '1,200 files');
  assert.ok(!happened('0001-01-01T00:00:00Z') && !happened(null) && happened(0));
  assert.equal(exact('2026-12-27 10:00:00.000Z'), '2026-12-27T10:00:00.000Z');
  assert.match(clock(Date.now()), /^\d\d:\d\d:\d\d\.\d{3}$/);
  assert.match(clock('2020-02-03T12:00:00Z'), /^Feb 0\d \d\d:\d\d$/);
});
