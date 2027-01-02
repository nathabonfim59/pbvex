// Uses the dashboard in a real browser with a real server that has the dashboard in it.
// node test/real.mjs SERVER_BINARY [NAME OF ONE PART]
// The app is the one in conformance/app. Each part starts a server of its own on a free port, with a new directory.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { all, check, PAGES, signIn as login, slowly, visit } from './browser.mjs';

const [binary, only] = [process.argv[2] && resolve(process.argv[2]), process.argv[3]];
if (!binary) { console.error('usage: node test/real.mjs SERVER_BINARY [NAME OF ONE PART]'); process.exit(2); }
const artifact = JSON.parse(readFileSync(process.env.PBVEX_ARTIFACT ?? new URL('../../conformance/app/artifact.json', import.meta.url), 'utf8'));
const nameOf = (module, name) => artifact.manifest.functions.find((f) => f.modulePath === `pbvex/${module}.ts` && f.exportName === name).name;
const signIn = login('root@example.com', 'password1234');
const freePort = () => new Promise((done) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => done(port)); }); });

/** Takes emails and keeps them. Nothing is sent on. */
async function mailbox() {
  const mails = [];
  const server = createServer((c) => {
    let text = '', body = false;
    c.on('error', () => {});
    c.write('220 localhost\r\n');
    c.on('data', (d) => {
      text += d;
      for (let end; (end = text.indexOf(body ? '\r\n.\r\n' : '\r\n')) >= 0; ) {
        const part = text.slice(0, end);
        text = text.slice(end + (body ? 5 : 2));
        if (body) { body = false; mails.push([...part.matchAll(/base64\r\n\r\n([\w+/=\r\n]+)/g)].map((m) => Buffer.from(m[1], 'base64').toString()).join('\n')); c.write('250 ok\r\n'); }
        else if (/^DATA/i.test(part)) { body = true; c.write('354 go on\r\n'); }
        else if (/^QUIT/i.test(part)) c.end('221 bye\r\n');
        else c.write('250 ok\r\n');
      }
    });
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return { mails, port: server.address().port, close: () => server.close() };
}

async function serve({ empty = false, mail = false, dashboard = true } = {}) {
  const box = mail ? await mailbox() : undefined;
  const dir = mkdtempSync(join(tmpdir(), 'pbvex-dashboard-'));
  const data = join(dir, 'data');
  execFileSync(binary, ['superuser', 'create', 'root@example.com', 'password1234', '--dir', data]);
  const port = await freePort();
  const url = `http://127.0.0.1:${port}`;
  const child = spawn(binary, ['serve', ...(dashboard ? ['--admin-ui'] : []), '--http', `127.0.0.1:${port}`, '--dir', data, '--publicDir', join(dir, 'none')], { stdio: 'ignore', env: { ...process.env, ...(box ? { PBVEX_SMTP_HOST: '127.0.0.1', PBVEX_SMTP_PORT: String(box.port), PBVEX_SMTP_SENDER_ADDRESS: 'app@example.com' } : {}) } });
  const gone = new Promise((done) => child.on('exit', done));
  const close = async () => { box?.close(); child.kill(); await Promise.race([gone, sleep(5000).then(() => child.kill('SIGKILL'))]); await gone; rmSync(dir, { recursive: true, force: true }); };
  try {
    for (let i = 0; ; i++) { if (await fetch(`${url}/api/health`).then((r) => r.ok, () => false)) break; if (i > 200) throw new Error('the server did not start'); await sleep(50); }
    let token = '';
    const ask = async (method, path, body) => {
      const raw = body instanceof Uint8Array;
      const r = await fetch(url + path, { method, headers: { ...(token && { authorization: `Bearer ${token}` }), 'content-type': raw ? 'image/png' : 'application/json' }, body: raw ? body : JSON.stringify(body) });
      const text = await r.text();
      if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${text}`);
      return text && JSON.parse(text);
    };
    token = (await ask('POST', '/api/collections/_superusers/auth-with-password', { identity: 'root@example.com', password: 'password1234' })).token;
    const deploy = async (change = () => {}) => {
      const a = structuredClone(artifact);
      change(a.manifest);
      const { deploymentId } = await ask('POST', '/api/pbvex/deployments', a);
      return ask('POST', `/api/pbvex/deployments/${deploymentId}/activate`, { atomic: true });
    };
    const admin = (method, path, body) => ask(method, `/api/pbvex/admin/${path}`, body);
    if (!empty) {
      await deploy((m) => { m.cronJobs = [{ name: 'tidy', schedule: '0 3 * * *', functionName: nameOf('things', 'later'), args: { ms: 3_600_000, text: 'from cron' } }]; });
      const add = async (table, document, component = '') => (await admin('POST', 'documents', { component, table, document })).document;
      const int = Buffer.alloc(8);
      int.writeBigInt64LE(9007199254740993n);
      const first = await add('items', { n: 1, group: 'a', big: { $integer: int.toString('base64') }, tags: ['x', 'y'], raw: { $bytes: 'AAEC' } });
      for (let n = 2; n <= 60; n++) await add('items', { n, group: n % 2 ? 'a' : 'b' });
      await add('links', { item: first._id, label: 'to the first' });
      await add('entries', { value: 'one' }, 'left').catch((e) => { throw new Error(`the component: ${e.message}`); });
    }
    return { url, ask, admin, deploy, close, mails: box?.mails };
  } catch (e) { await close(); throw e; }
}

const parts = [];
const part = (name, options, f) => { if (!only || only === name) parts.push(() => check(name, () => serve(options), f)); };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

part('nothing there yet', { empty: true }, async ({ run }) => {
  await run(`await set(await until(() => field('Email')), 'root@example.com'); await set(field('Password'), 'wrong'); await click('button', 'Sign in'); await until(() => $('[role=alert]'));`);
  await run(signIn);
  for (const [page, text] of [['', 'Deploy your first app'], ['data', 'There are no tables yet'], ['functions', 'There are no functions yet'], ['jobs', 'No function has scheduled anything yet'], ['files', 'Nothing is stored yet'], ['accounts', 'Nobody has an account yet'], ['deployments', 'Nothing is deployed yet'], ['settings', 'Longest run']]) await run(`await go('#/${page}'); await sees(${JSON.stringify(text)});`);
  await run(`await go('#/auth/confirm-verification/broken'); await set(await until(() => field('Password')), 'x'); await click('button', 'Confirm'); await sees('nvalid');`);
});

part('too many wrong passwords', { empty: true }, async ({ run }) => {
  await run(`for (let i = 0; i < 12; i++) { await set(await until(() => field('Email')), 'root@example.com'); await set(field('Password'), 'wrong' + i); await click('button', 'Sign in'); await new Promise((r) => setTimeout(r, 50)); await until(() => { const b = $('button', 'Sign in'); return b && !b.disabled; }); } await sees('Too many failed attempts.');`);
});

part('documents', {}, async ({ run }) => {
  await run(signIn);
  await run(`await go('#/data?t=items'); await until(() => document.querySelectorAll('tbody tr').length === 50); await click('button', 'Show more'); await until(() => document.querySelectorAll('tbody tr').length === 60);`);
  await run(`await click('button', 'Filter'); await set('select[aria-label=Field]', 'n'); await set('select[aria-label=Comparison]', 'gte'); await set('input[aria-label=Value]', '58'); await click('button', 'Apply'); await until(() => document.querySelectorAll('tbody tr').length === 3);`);
  await run(`await go('#/data?t=items&s=asc'); await sees('9007199254740993'); await click('tbody td a'); await until(() => field('big')?.value === '9007199254740993'); await set(field('big'), '9007199254740995'); await click('.field:has(#' + CSS.escape(field('tags').id) + ') button', 'Leave out'); await click('dialog button', 'Save changes'); await until(() => !$('dialog form')); await sees('9007199254740995');`);
  await run(`await go('#/data?t=links'); await until(() => $('h1', 'links')); await click('button', 'New document'); await set(await until(() => field('label')), 'broken'); await set(field('item'), 'nonsense'); await click('dialog button', 'Add document'); await sees('expected an id of'); await click('dialog button', 'Close'); await click('dialog .row button', 'Close'); await until(() => !$('dialog form'));`);
  await run(`await click('tbody tr td:nth-child(3) a'); await until(() => $('dialog h2', 'Document in items')); await click('dialog button', 'Close');`);
  await run(`await go('#/data?c=left&t=entries'); await until(() => $('h1', 'entries')); await until(() => document.querySelectorAll('tbody tr').length === 1); await click('button', 'New document'); await set(await until(() => field('value')), 'two'); await click('dialog button', 'Add document'); await until(() => document.querySelectorAll('tbody tr').length === 2); await click('thead input'); await click('button', 'Delete'); await sees('Delete 2 documents?'); await click('dialog button', 'Delete'); await sees('This table is empty.');`);
});

part('functions, logs and jobs', {}, async ({ run }) => {
  await run(signIn);
  await run(`await go('#/functions/${encodeURIComponent(nameOf('things', 'echo'))}'); await set(await until(() => field('Arguments')), '{"value": {"deep": [1, "zwei"]}}'); await click('button', 'Run'); await sees('It worked'); await sees('zwei');`);
  await run(`await go('#/functions/${encodeURIComponent(nameOf('things', 'strict'))}'); await until(() => $('h1', 'strict')); await set(await until(() => field('Arguments')), '{"a": "x"}'); await click('button', 'Run'); await until(() => $('.run [role=alert], .run h2.error'));`);
  await run(`await go('#/functions/${encodeURIComponent(nameOf('data', 'failing'))}'); await until(() => $('h1', 'failing')); await click('button', 'Run'); await sees('It failed'); await click('a', 'Log of this run'); await until(() => document.querySelectorAll('summary').length > 0); await click('summary');`);
  await run(`await go('#/logs?show=runs'); await until(() => document.querySelectorAll('tbody tr').length >= 2); await set('select[aria-label=Outcome]', 'failed'); await until(() => { const r = [...document.querySelectorAll('tbody td:nth-child(3)')]; return r.length && !r.some((x) => x.textContent.trim() === 'ok'); });`);
  // The schedule runs a function that puts another one an hour ahead.
  await run(`await go('#/jobs'); await sees('tidy'); await click('button', 'Turn off'); await sees('Schedules are off'); await click('button', 'Turn on'); await until(() => $('button', 'Turn off')); await click('button', 'Run now'); await until(() => $('dialog h2', 'Job ')); await sees('completed'); await click('dialog button', 'Close');`);
  await run(`await set('select[aria-label=Status]', 'pending'); await until(() => { const r = document.querySelectorAll('section:nth-of-type(2) tbody tr'); return r.length === 1 && r[0].textContent.includes('pending'); }); await click('section:nth-of-type(2) td a'); await click('dialog button', 'Cancel it'); await sees('canceled'); await click('dialog button', 'Run again'); await sees('It runs again now.');`);
});

part('files, accounts and deployments', {}, async ({ run, server }) => {
  await server.ask('POST', (await server.admin('POST', 'files/upload', {})).path, PNG);
  await run(signIn);
  await run(`await go('#/files'); await sees('1 file'); await click('td a'); const i = await until(() => $('dialog img')); await until(() => i.complete && i.naturalWidth === 1); await click('dialog button', 'Delete'); await click('dialog .row button', 'Delete'); await sees('Nothing is stored yet');`);
  await run(`await go('#/accounts'); await click('button', 'New account'); await set(await until(() => field('Email')), 'ann@example.com'); await set(field('Password'), 'password123'); await click('dialog button', 'Add'); await until(() => !$('dialog form')); await sees('ann@example.com'); await click('button', 'New account'); await set(await until(() => field('Email')), 'ann@example.com'); await set(field('Password'), 'password123'); await click('dialog button', 'Add'); await sees('nique'); await click('dialog button', 'Close'); await click('dialog .row button', 'Close'); await until(() => !$('dialog form'));`);
  await run(`await click('td a', 'ann@'); await until(() => field('The email is confirmed')); field('The email is confirmed').click(); await click('dialog button', 'Save changes'); await sees('Saved.'); await go('#/accounts'); await click('td a', 'ann@'); await until(() => field('The email is confirmed')?.checked); await click('dialog button', 'Sign out everywhere'); await click('dialog .row button', 'Sign out'); await go('#/accounts'); await until(() => !$('dialog form'));`);
  await run(`await go('#/functions/${encodeURIComponent(nameOf('things', 'who'))}'); await set(await until(() => field('Signed in as')), 'users'); await set(await until(() => field('Email or id')), 'ann@example.com'); await click('button', 'Run'); await sees('It worked'); await until(() => $('.run').innerText.includes('ann@example.com') || /[a-z0-9]{15}/.test($('.run').innerText));`);
  await run(`await go('#/accounts'); await click('button', 'Emails'); const own = (await until(() => field('Text, in HTML'))).value; await set(field('Text, in HTML'), 'Hello'); await click('dialog button', 'Save'); await sees('{TOKEN}'); await until(() => $('dialog [role=alert]')); await set(field('Text, in HTML'), 'Hello {TOKEN}'); await click('dialog button', 'Save'); await click('dialog button', 'Use the server'); await until(() => field('Text, in HTML').value === own); await click('dialog button', 'Close');`);
  await run(`await click('.tabs a', 'Administrators'); await click('td a'); await click('dialog button', 'Delete'); await click('dialog .row button', 'Delete'); await until(() => $('.said p')); return $('.said p').innerText;`);
  // A second deployment, and back to the first.
  await server.deploy((m) => { m.deploymentId = 'dep_second'; });
  await run(`await go('#/deployments'); await until(() => document.querySelectorAll('tbody tr').length === 2); await click('button', 'Go back to it'); await click('dialog button', 'Go back'); await sees('is active.'); await until(() => $('tbody tr:nth-child(2)')?.textContent.includes('active')); await click('td a'); await until(() => $('dialog h2'));`);
  await run(`await go('#/settings'); await sees('Longest run');`);
});

part('how accounts sign in', {}, async ({ run, server }) => {
  const settings = async (name) => (await server.admin('GET', 'groups')).groups.find((g) => g.name === name).settings;
  const signUp = (email) => fetch(`${server.url}/api/collections/users/records`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'password123', passwordConfirm: 'password123' }) }).then((r) => r.status);
  assert.equal(await signUp('first@example.com'), 200);
  await run(signIn);
  await run(`await go('#/accounts'); await sees('Anybody can create an account'); await click('button', 'Sign-in'); (await until(() => field('Anybody can'))).click(); field('People can delete').click(); await click('dialog button', 'Save'); await until(() => !$('dialog form')); await sees('Only administrators add accounts');`);
  assert.equal(await signUp('second@example.com'), 403);
  // A site with addresses and a secret of its own, and then a second step.
  await run(`await click('button', 'Sign-in'); (await until(() => field('Account at'))).click(); await set('dialog select', 'oidc'); const site = await until(() => $('.site', 'OpenID Connect')); const inside = (label) => [...site.querySelectorAll('label')].find((l) => l.textContent.startsWith(label)).control; await set(inside('Client id'), 'acme'); await set(inside('Client secret'), 'hidden'); await set(inside('Name on'), 'Acme'); for (const l of ['Address to', 'Address for tokens', 'Address for user']) await set(inside(l), 'https://id.example.com/x'); field('Ask for two').click(); await click('dialog button', 'Save'); await until(() => !$('dialog form')); await sees('in two steps');`);
  const now = await settings('users');
  assert.deepEqual([now.signUp, now.selfDelete, now.password.enabled, now.otp.enabled, now.mfa.enabled, now.oauth2.enabled], ['closed', false, true, false, true, true]);
  assert.deepEqual(now.oauth2.providers.map((p) => [p.name, p.clientId, p.displayName, p.hasSecret]), [['oidc', 'acme', 'Acme', true]]);
  assert.ok(!JSON.stringify(now).includes('hidden'));
  // The secret stays when something else changes, and is asked for again when it would go to another address.
  await run(`await click('button', 'Sign-in'); const site = await until(() => $('.site', 'OpenID Connect')); const inside = (label) => [...site.querySelectorAll('label')].find((l) => l.textContent.startsWith(label)).control; await set(inside('Client id'), 'acme2'); await click('dialog button', 'Save'); await until(() => !$('dialog form'));`);
  assert.deepEqual((await settings('users')).oauth2.providers.map((p) => [p.clientId, p.hasSecret]), [['acme2', true]]);
  await run(`await click('button', 'Sign-in'); const site = await until(() => $('.site', 'OpenID Connect')); const inside = (label) => [...site.querySelectorAll('label')].find((l) => l.textContent.startsWith(label)).control; await set(inside('Address for tokens'), 'https://other.example.com/x'); await until(() => inside('Client secret').required); await click('dialog button', 'Close'); await click('dialog .row button', 'Drop them'); await until(() => !$('dialog form'));`);
  // No code arrives without a mail server, so the server refuses what would lock administrators out.
  await run(`await click('.tabs a', 'Administrators'); await until(() => $('button', 'New administrator')); await click('button', 'Sign-in'); (await until(() => field('Code by email'))).click(); await sees('no code arrives'); await until(() => !field('Ask for two').disabled); field('Ask for two').click(); await click('dialog button', 'Save'); await click('dialog button', 'Turn it on'); await until(() => $('dialog [role=alert]', 'Administrators need one-time codes'));`);
  assert.equal((await settings('_superusers')).mfa.enabled, false);
});

part('a second step for administrators', { empty: true, mail: true }, async ({ run, server }) => {
  await run(signIn);
  await run(`await go('#/accounts?group=_superusers&id=sign-in'); (await until(() => field('Code by email'))).click(); await until(() => !field('Ask for two').disabled); field('Ask for two').click(); await click('dialog button', 'Save'); await click('dialog button', 'Turn it on'); await until(() => !$('dialog form')); await sees('in two steps'); await click('button', 'Sign out');`);
  await run(`await set(await until(() => field('Email')), 'root@example.com'); await set(field('Password'), 'password1234'); await click('button', 'Sign in'); await sees('Enter the code');`);
  for (let i = 0; !server.mails.length && i < 100; i++) await sleep(50);
  const code = /\b\d{8}\b/.exec(server.mails.at(-1) ?? '')?.[0];
  assert.ok(code, `no code in ${server.mails.at(-1)}`);
  await run(`await set(await until(() => field('Code')), '${code === '00000000' ? '1' : '0'.repeat(8)}'); await click('button', 'Sign in'); await until(() => $('[role=alert]')); await set(field('Code'), '${code}'); await click('button', 'Sign in'); await until(() => $('nav[aria-label=Main]')); await sees('root@example.com');`);
});

// The links in the emails work without the dashboard too, by a small page of the server.
for (const dashboard of [false, true]) part(`links in emails with${dashboard ? '' : 'out'} the dashboard`, { empty: true, mail: true, dashboard }, async ({ run, server }) => {
  const users = '/api/collections/users';
  const { id } = await server.ask('POST', `${users}/records`, { email: 'ann@example.com', password: 'password123', passwordConfirm: 'password123' });
  const signedIn = async (identity, password) => (await fetch(`${server.url}${users}/auth-with-password`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ identity, password }) })).json();
  // Gives the end of the link in the next email, as somebody who clicks on it.
  const link = async (action, body, token) => {
    const before = server.mails.length;
    const r = await fetch(`${server.url}${users}/${action}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(token && { authorization: token }) }, body: JSON.stringify(body) });
    assert.equal(r.status, 204, `${action}: ${await r.text()}`);
    for (let i = 0; server.mails.length === before && i < 100; i++) await sleep(50);
    const found = /href="[^"]*?\/_\/(#\/auth\/[\w-]+\/[\w.-]+)"/.exec(server.mails.at(-1) ?? '')?.[1];
    assert.ok(found, `no link in ${server.mails.at(-1)}`);
    return found;
  };
  await run(`await go('#/auth/nonsense/x'); await sees('whole link'); await go('#/auth/confirm-password-reset/broken'); await set(await until(() => field('New password')), 'password456'); await set(field('The same again'), 'password456'); await click('button', 'Change password'); await until(() => $('[role=alert]'));`);
  // Opening the link confirms nothing, because somebody else may have signed up with the address.
  const verified = async (who) => (await server.ask('GET', `${users}/records/${who}`)).verified;
  await run(`await go('${await link('request-verification', { email: 'ann@example.com' })}'); await sees('ann@example.com'); await sees('close this page'); await until(() => field('Password'));`);
  await sleep(500);
  assert.equal(await verified(id), false, 'opening the link confirmed the address');
  await run(`await set(field('Password'), 'wrong'); await click('button', 'Confirm'); await until(() => $('[role=alert]'));`);
  assert.equal(await verified(id), false, 'a wrong password confirmed the address');
  await run(`await set(field('Password'), 'password123'); await click('button', 'Confirm'); await sees('Your email is confirmed');`);
  assert.equal(await verified(id), true);
  // Without password sign-in there is only the button.
  const bob = await server.ask('POST', `${users}/records`, { email: 'bob@example.com', password: 'password123', passwordConfirm: 'password123' });
  const set = (settings) => server.ask('PATCH', '/api/pbvex/admin/groups/users', { settings });
  await set({ password: { enabled: false }, otp: { enabled: true } });
  await run(`await go('${await link('request-verification', { email: 'bob@example.com' })}'); await sees('bob@example.com'); await sees('close this page'); if (field('Password')?.checkVisibility()) throw new Error('asks for a password');`);
  await sleep(500);
  assert.equal(await verified(bob.id), false, 'opening the link confirmed the address');
  await run(`await click('button', 'Confirm'); await sees('Your email is confirmed');`);
  assert.equal(await verified(bob.id), true);
  await set({ password: { enabled: true }, otp: { enabled: false } });
  await run(`await go('${await link('request-password-reset', { email: 'ann@example.com' })}'); await set(await until(() => field('New password')), 'password456'); await set(field('The same again'), 'password457'); await click('button', 'Change password'); await sees('aren’t the same'); await set(field('The same again'), 'password456'); await click('button', 'Change password'); await sees('Your password is changed');`);
  assert.ok(!(await signedIn('ann@example.com', 'password123')).token, 'the old password still works');
  const { token } = await signedIn('ann@example.com', 'password456');
  assert.ok(token, 'the new password does not work');
  await run(`await go('${await link('request-email-change', { newEmail: 'ann2@example.com' }, token)}'); await sees('ann2@example.com'); await set(field('Password'), 'wrong'); await click('button', 'Confirm'); await until(() => $('[role=alert]')); await set(field('Password'), 'password456'); await click('button', 'Confirm'); await sees('Your email is changed');`);
  assert.ok((await signedIn('ann2@example.com', 'password456')).token, 'the new address does not work');
});

part('every page', {}, async ({ run, cli }) => {
  await cli('set', 'viewport', '360', '740');
  await run(signIn);
  await run(slowly);
  for (const page of [...PAGES, 'data?t=items', 'data?t=items&id=new', 'accounts?id=sign-in']) {
    const { wide, text } = await run(visit(page));
    assert.ok(wide <= 360, `${page} is ${wide} wide`);
    const odd = /.{0,80}(This server can’t show|undefined|NaN|Invalid Date|\[object).{0,80}/.exec(text);
    assert.ok(!odd, `${page} shows: ${odd?.[0]}`);
  }
});

await all(parts);
