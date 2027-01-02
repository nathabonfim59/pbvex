// Uses the dashboard in a real browser against the mock. Needs a build, and `agent-browser` on the path.
// Each part has a server and a browser of its own, and three run side by side.
// node test/pages.mjs [NAME OF ONE PART]
import assert from 'node:assert/strict';
import { all, check, PAGES, signIn as login, slowly, visit } from './browser.mjs';
import { start } from './mock.mjs';

const only = process.argv[2];

const parts = [];
const part = (name, options, f) => { if (!only || only === name) parts.push(() => check(name, () => start(options), f)); };

const signIn = login();


part('signing in', {}, async ({ run, cli }) => {
  await run(`await set(await until(() => field('Email')), 'admin@example.com'); await set(field('Password'), 'wrong'); await click('button', 'Sign in'); await sees('Failed to authenticate.');`);
  await run(signIn);
  assert.equal(await run(`return localStorage.length + ':' + sessionStorage.getItem('pbvex-admin').includes('admin@example.com')`), '0:true');
  await cli('reload');
  await run(`await sees('Overview'); await click('button', 'Sign out'); await sees('Administrator sign-in'); if (sessionStorage.getItem('pbvex-admin')) throw new Error('still there');`);
  // A token that the server refuses ends the session.
  await run(`sessionStorage.setItem('pbvex-admin', JSON.stringify({ token: 'a.' + btoa(JSON.stringify({ exp: 9e9, collectionId: 'users' })) + '.c', email: 'x', id: 'x' }));`);
  await cli('reload');
  await run(`await sees('Your session ended.')`);
  // The links in emails work without signing in.
  const mail = (type) => `x.${Buffer.from(JSON.stringify({ collectionId: 'users', type, newEmail: 'neu@exämple.com' })).toString('base64url')}.y`;
  await run(`await go('#/auth/confirm-verification/${mail('verification')}'); await sees('close this page'); await set(await until(() => field('Password')), 'wrong'); await click('button', 'Confirm'); await until(() => $('[role=alert]')); await set(field('Password'), 'password123'); await click('button', 'Confirm'); await sees('Your email is confirmed.');`);
  await run(`await go('#/auth/confirm-password-reset/${mail('passwordReset')}'); await set(await until(() => field('New password')), 'password456'); await set(field('The same again'), 'other'); await click('button', 'Change password'); await sees('aren’t the same'); await set(field('The same again'), 'password456'); await click('button', 'Change password'); await sees('Your password is changed.');`);
  await run(`await go('#/auth/confirm-email-change/${mail('emailChange')}'); await sees('neu@exämple.com'); await set(field('Password'), 'password123'); await click('button', 'Confirm'); await sees('Your email is changed.');`);
  await run(`await go('#/auth/confirm-verification/broken'); await set(await until(() => field('Password')), 'x'); await click('button', 'Confirm'); await sees('Invalid or expired token.');`);
});

part('documents', {}, async ({ run }) => {
  await run(signIn);
  await run(`await go('#/data?t=tasks'); await until(() => document.querySelectorAll('tbody tr').length === 50); await click('button', 'Show more'); await until(() => document.querySelectorAll('tbody tr').length === 100);`);
  // A filter goes into the address.
  await run(`await click('button', 'Filter'); await set('select[aria-label=Field]', 'points'); await set('select[aria-label=Comparison]', 'gte'); await set('input[aria-label=Value]', 'x'); await click('button', 'Apply'); await sees('It must be a number.'); await set('input[aria-label=Value]', '12'); await click('button', 'Apply'); await until(() => location.hash.includes('gte')); await until(() => { const r = document.querySelectorAll('tbody tr').length; return r > 0 && r < 20; });`);
  await run(`await go('#/data?t=tasks&s=asc'); await until(() => $('tbody td:nth-child(3)')?.textContent.trim() === 'Write the release notes');`);
  // Only what was changed is sent.
  const sent = await run(`const real = fetch, sent = []; window.fetch = (u, o) => { if (o?.method === 'PATCH') sent.push(JSON.parse(o.body)); return real(u, o); };
    await click('tbody td a'); await set(await until(() => field('text')), 'Something else'); await click('dialog button', 'Save changes'); await until(() => !$('dialog form')); await sees('Something else'); window.fetch = real; return sent;`);
  assert.deepEqual(sent, [{ component: '', set: { text: 'Something else' }, unset: [] }]);
  // An optional field can be left out again, and an integer keeps all its digits.
  await run(`await go('#/data?t=projects&s=asc'); await sees('9007199254740993'); await click('tbody td a'); await until(() => field('budget')?.value === '9007199254740993'); await set(field('budget'), '9007199254740995'); await click('.field:has(#' + field('color').id + ') button', 'Leave out'); await click('dialog button', 'Save changes'); await sees('9007199254740995'); if (document.body.innerText.includes('#234e96')) throw new Error('still set');`);
  // Unsaved work isn't lost by accident, and Escape goes the same way.
  await run(`await click('tbody td a'); await set(await until(() => field('name')), 'Lost'); await click('dialog button', 'Close'); await sees('Close without saving?'); await click('dialog button', 'Cancel'); if (field('name').value !== 'Lost') throw new Error('lost'); await click('dialog button', 'Close'); await click('dialog .row button', 'Close'); await until(() => !$('dialog form'));`);
  // New ones: what is wrong stands at its field.
  await run(`await go('#/data?t=comments'); await until(() => $('h1', 'comments')); await click('button', 'New document'); await set(await until(() => field('author')), 'Me'); await set(field('body'), 'Hello'); await set(field('task'), 'nonsense'); await click('dialog button', 'Add document'); await sees('expected an id of tasks'); await click('dialog button', 'Close'); await click('dialog .row button', 'Close');`);
  await run(`await go('#/data?c=counter&t=counts'); await until(() => $('h1', 'counts')); await click('button', 'New document'); await set(await until(() => field('key')), 'clicks'); await set(field('value'), '7'); await click('dialog button', 'Add document'); await until(() => document.querySelectorAll('tbody tr').length === 2);`);
  await run(`await click('thead input'); await click('button', 'Delete'); await sees('Delete 2 documents?'); await click('dialog button', 'Delete'); await sees('This table is empty.');`);
  // Following an id opens the document that it names.
  await run(`await go('#/data?t=comments'); await until(() => $('h1', 'comments')); await click('tbody tr td:nth-child(3) a'); await until(() => $('dialog h2', 'Document in tasks'));`);
  await run(`await go('#/data?t=nothing'); await sees('There is no table called nothing');`);
});

part('functions, logs and jobs', {}, async ({ run }) => {
  await run(signIn);
  await run(`await go('#/functions'); await click('td a', 'list'); await until(() => $('h1', 'list')); if (JSON.parse(field('Arguments').value).limit !== 50) throw new Error('no example'); await click('button', 'Run'); await sees('It worked'); await sees('ran as nobody');`);
  await run(`await set(field('Signed in as'), 'users'); await set(await until(() => field('Email or id')), 'nobody@example.com'); await click('button', 'Run'); await sees('There is no account nobody@example.com'); await set(field('Email or id'), 'person3@example.com'); await click('button', 'Run'); await until(() => /ran as [0-9a-f]{15}/.test(document.body.innerText));`);
  await run(`await set(field('Arguments'), '{"limit": "x"}'); await click('button', 'Run'); await sees('expected a number'); await set(field('Arguments'), '[]'); await click('button', 'Run'); await sees('must be an object');`);
  await run(`await go('#/functions'); await click('td a', 'broken'); await until(() => $('h1', 'broken')); await click('button', 'Run'); await sees('It failed'); await click('a', 'Log of this run'); await until(() => document.querySelectorAll('summary').length === 1); await click('summary'); await sees('handler_execution');`);
  // New entries appear by themselves, once each.
  const [before, after] = await run(`await go('#/logs'); await until(() => document.querySelectorAll('summary').length > 80); const before = document.querySelectorAll('summary').length;
    const name = [...document.querySelectorAll('.hint')].map((x) => x.textContent).find((x) => x.includes('broken')); const s = JSON.parse(sessionStorage.getItem('pbvex-admin'));
    await fetch('/api/pbvex/admin/functions/run', { method: 'POST', headers: { authorization: 'Bearer ' + s.token }, body: JSON.stringify({ name, args: {} }) });
    await until(() => document.querySelectorAll('summary').length > before); await new Promise((r) => setTimeout(r, 2300)); return [before, document.querySelectorAll('summary').length];`);
  assert.equal(after, before + 1);
  await run(`await set('select[aria-label=Level]', 'error'); await until(() => [...document.querySelectorAll('.level')].every((x) => x.textContent.trim() === 'error')); await set('input[type=search]', 'nothing like it'); await sees('No entry matches.');`);
  await run(`await go('#/logs?show=runs'); await until(() => document.querySelectorAll('tbody tr').length > 50); await set('select[aria-label=Outcome]', 'failed'); await until(() => ![...document.querySelectorAll('tbody td:nth-child(3)')].some((x) => x.textContent.trim() === 'ok'));`);
  await run(`await go('#/jobs'); await sees('cleanup'); await click('button', 'Turn off'); await sees('Schedules are off'); await click('button', 'Turn on'); await until(() => $('button', 'Turn off')); await click('button', 'Run now'); await until(() => $('dialog h2', 'Job ')); await sees('completed'); await click('dialog button', 'Close');`);
  await run(`await set('select[aria-label=Status]', 'pending'); await until(() => document.querySelectorAll('section:nth-of-type(2) tbody tr').length === 1); await click('section:nth-of-type(2) td a'); await click('dialog button', 'Cancel it'); await sees('canceled'); await click('dialog button', 'Run again'); await sees('It runs again now.');`);
});

part('files, accounts and deployments', {}, async ({ run }) => {
  await run(signIn);
  await run(`await go('#/files'); await sees('7 files'); await set('select[aria-label=Type]', 'image/'); await until(() => document.querySelectorAll('tbody tr').length === 3); await click('td a', 'cat.svg'); const i = await until(() => $('dialog img')); await until(() => i.complete && i.naturalWidth === 640); await click('dialog button', 'Delete'); await sees('Delete this file?'); await click('dialog .row button', 'Delete'); await sees('6 files');`);
  await run(`await go('#/accounts'); await until(() => document.querySelectorAll('tbody tr').length === 50); await set('input[type=search]', 'person12@'); await until(() => document.querySelectorAll('tbody tr').length === 1); await click('td a'); await set(await until(() => field('name')), 'Barbara'); await click('dialog button', 'Save changes'); await sees('Barbara');`);
  await run(`await click('button', 'New account'); await set(await until(() => field('Email')), 'person1@example.com'); await set(field('Password'), 'password123'); await click('dialog button', 'Add'); await sees('email: Value must be unique.'); await set(field('Email'), 'new@example.com'); await click('dialog button', 'Add'); await until(() => !$('dialog form')); await sees('users 65');`);
  await run(`await click('button', 'Emails'); await set(await until(() => field('Text, in HTML')), 'Hello'); await click('dialog button', 'Save'); await sees('must contain {TOKEN}'); await set(field('Text, in HTML'), 'Hello {TOKEN}'); await click('dialog button', 'Save'); await until(() => $('dialog button', 'Use the server')); await click('dialog button', 'Use the server'); await until(() => field('Text, in HTML').value.includes('Go on')); await click('dialog button', 'Close');`);
  await run(`await click('.tabs a', 'Administrators'); await sees('(you)'); await click('td a'); await click('dialog button', 'Delete'); await click('dialog .row button', 'Delete'); await sees('the only existing superuser'); if (!$('.said p')?.checkVisibility()) throw new Error('not above the panel');`);
  await run(`await go('#/deployments'); await click('button', 'Activate'); await click('dialog button', 'Activate'); await sees('Activation failed.'); await sees('12 documents don’t fit the schema'); await click('button', 'Go back to it'); await click('dialog button', 'Go back'); await sees('is active.'); await until(() => $('tbody tr:nth-child(2)')?.textContent.includes('active'));`);
  await run(`await go('#/settings'); await sees('STRIPE_KEY'); await sees('missing');`);
});

part('how accounts sign in', {}, async ({ run, server }) => {
  const groups = async () => run(`const { token } = JSON.parse(sessionStorage.getItem('pbvex-admin')); return (await (await fetch('/api/pbvex/admin/groups', { headers: { authorization: 'Bearer ' + token } })).json()).groups;`);
  const users = async () => (await groups()).find((g) => g.name === 'users').settings;
  await run(signIn);
  await run(`await go('#/accounts'); await sees('Anybody can create an account'); await click('button', 'Sign-in'); (await until(() => field('Anybody can'))).click(); field('People can delete').click(); field('Code by email').click(); await set(await until(() => field('Digits')), '6'); field('Ask for two').click(); await set(await until(() => field('Time for')), '300'); await click('dialog button', 'Save'); await until(() => !$('dialog form')); await sees('Only administrators add accounts'); await sees('in two steps');`);
  let now = await users();
  assert.deepEqual([now.signUp, now.selfDelete, now.otp, now.mfa], ['closed', false, { enabled: true, duration: 180, length: 6 }, { enabled: true, duration: 300 }]);
  assert.equal(now.oauth2.providers[0].hasSecret, true);
  assert.equal(await run(`await click('button', 'Sign-in'); const offered = (await until(() => $('dialog select'))).innerText; await click('dialog button', 'Close'); await until(() => !$('dialog form')); return offered.includes('GitHub') && offered.includes('Microsoft');`), true);
  // Another site needs its own secret. The one that is stored stays.
  await run(`await click('button', 'Sign-in'); await set('dialog select', 'oidc'); const site = await until(() => $('.site', 'OpenID Connect')); const inside = (label) => [...site.querySelectorAll('label')].find((l) => l.textContent.startsWith(label)).control; if (site.querySelector(':invalid') !== inside('Client id')) throw new Error('an empty client id is allowed'); await set(inside('Client id'), 'acme'); await set(inside('Client secret'), 'hidden'); for (const l of ['Address to', 'Address for tokens', 'Address for user']) await set(inside(l), 'https://id.example.com/x'); await click('dialog button', 'Save'); await until(() => !$('dialog form')); await sees('oidc');`);
  now = await users();
  assert.deepEqual(now.oauth2.providers.map((p) => [p.name, p.clientId, p.hasSecret, p.tokenURL]), [['google', 'acme.apps.example.com', true, ''], ['oidc', 'acme', true, 'https://id.example.com/x']]);
  assert.ok(!JSON.stringify(now).includes('hidden'));
  // What the server refuses is shown, and nothing is lost.
  await run(`await click('button', 'Sign-in'); for (const l of ['Email and password', 'Code by email', 'Account at another', 'Ask for two']) (await until(() => field(l))).click(); await click('dialog button', 'Save'); await until(() => $('dialog [role=alert]', 'Nobody could')); if (field('Email and password').checked) throw new Error('the form was reset'); await click('dialog button', 'Close'); await click('dialog .row button', 'Drop them'); await until(() => !$('dialog form'));`);
  // Administrators keep their password, and are told how to get back in.
  await run(`await click('.tabs a', 'Administrators'); await until(() => $('button', 'New administrator')); await click('button', 'Sign-in'); if (!(await until(() => field('Email and password'))).disabled || field('Anybody can') || field('Account at')) throw new Error('not the form for administrators'); if (!field('Ask for two').disabled) throw new Error('two steps with one way'); field('Code by email').click(); await until(() => !field('Ask for two').disabled); field('Ask for two').click(); await click('dialog button', 'Save'); await sees('password-only'); await click('dialog button', 'Turn it on'); await until(() => !$('dialog form')); await sees('in two steps');`);
});

part('nothing there yet', { empty: true }, async ({ run }) => {
  await run(signIn);
  for (const [page, text] of [['', 'Deploy your first app'], ['data', 'There are no tables yet'], ['functions', 'There are no functions yet'], ['jobs', 'No function has scheduled anything yet'], ['files', 'Nothing is stored yet'], ['accounts', 'Nobody has an account yet'], ['deployments', 'Nothing is deployed yet'], ['settings', 'aren’t sent']]) await run(`await go('#/${page}'); await sees(${JSON.stringify(text)});`);
});

part('a server without the admin API', { old: true }, async ({ run }) => {
  await run(signIn);
  for (const page of PAGES) await run(`await go('#/${page}'); await sees('This server can’t show');`);
});

part('on a phone', {}, async ({ run, cli }) => {
  await cli('set', 'viewport', '360', '740');
  await run(signIn);
  await run(slowly);
  for (const page of [...PAGES, 'data?t=tasks', 'data?t=tasks&id=new', 'accounts?id=new', 'accounts?id=sign-in']) {
    const { text } = await run(visit(page));
    assert.doesNotMatch(text, /This server can’t show|undefined|NaN|Invalid Date|\[object/, page);
    const wide = await run(`return [document.documentElement.scrollWidth, ...[...document.querySelectorAll('dialog .body')].map((x) => x.scrollWidth)];`);
    for (const w of wide) assert.ok(w <= 360, `${page} is ${w} wide`);
    const nameless = await run(`return [...document.querySelectorAll('button, a, input, select, textarea')].filter((e) => e.checkVisibility() && !(e.getAttribute('aria-label') || e.textContent.trim() || e.labels?.length || e.title)).map((e) => e.outerHTML);`);
    assert.deepEqual(nameless, [], `${page}: controls without a name`);
  }
});

await all(parts);
