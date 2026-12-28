// What the browser tests share. It needs `agent-browser` on the path.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const exec = promisify(execFile);
export const PAGES = ['', 'data', 'functions', 'logs', 'logs?show=runs', 'jobs', 'files', 'accounts', 'deployments', 'settings'];

/** Opens the dashboard of the server that `start` gives, in a browser of its own, and does `f` there. */
export async function check(name, start, f) {
  const server = await start();
  const session = `pbvex-dashboard-test-${process.pid}-${name.replaceAll(' ', '-')}`;
  const cli = async (...args) => (await exec('agent-browser', ['--session', session, '--json', ...args], { timeout: 60_000, maxBuffer: 1 << 24 }).catch((e) => { if (!e.stdout) throw e; return e; })).stdout;
  // Runs in the page. `$` finds one element by selector and text, `set` types into an input.
  const run = async (code) => {
    const out = JSON.parse(await cli('eval', `(async () => {
      const $ = (sel, text) => [...document.querySelectorAll(sel)].find((e) => e.checkVisibility() && (text === undefined || (e.getAttribute('aria-label') ?? e.textContent).trim().replace(/\\s+/g, ' ').startsWith(text)));
      const until = async (g, what) => { const end = Date.now() + 15000; while (Date.now() < end) { const x = await g(); if (x) return x; await new Promise((r) => setTimeout(r, 30)); } throw new Error('never came: ' + (what ?? g)); };
      const click = async (sel, text) => (await until(() => { const e = $(sel, text); return e && !e.disabled && e; }, sel + ' ' + text)).click();
      const set = async (e, v) => { e = typeof e === 'string' ? await until(() => $(e), e) : e; e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); await new Promise((r) => setTimeout(r)); };
      const field = (label) => { const l = $('label', label); return l && (l.control ?? document.getElementById(l.htmlFor)); };
      const sees = (text) => until(() => document.body.innerText.includes(text), text);
      // By a link, because the router loads the page anew when only the address changes.
      const go = async (hash) => { const a = document.createElement('a'); a.href = hash; document.body.append(a); a.click(); a.remove(); await until(() => location.hash === a.hash, hash); await new Promise((r) => setTimeout(r, 60)); };
      ${code}
    })()`));
    if (!out.success) throw new Error(`${name}: ${out.error}\n${code}`);
    return out.data.result;
  };
  try {
    await cli('open', `${server.url}/_/`);
    await f({ run, cli, server });
    const errors = JSON.parse(await cli('errors')).data;
    assert.deepEqual(errors.errors ?? errors, [], `${name}: errors in the page`);
    const { messages = [] } = JSON.parse(await cli('console')).data;
    // The browser reports refused requests itself.
    assert.deepEqual(messages.filter((m) => ['error', 'warning'].includes(m.type) && !/status of 4\d\d/.test(m.text)), [], `${name}: messages in the console`);
    console.log(`ok   ${name}`);
  } catch (e) {
    process.exitCode = 1;
    console.log(`FAIL ${name}\n${e.stack}\n--- page ---\n${await run('return location.href + "\\n" + document.body.innerText.slice(0, 1500)').catch(() => '')}`);
  } finally {
    await cli('close').catch(() => {});
    await server.close();
  }
}

/** Makes every answer late, so that what a page shows while it waits can be seen. */
export const slowly = `const real = window.fetch; window.fetch = async (...a) => { const r = await real(...a); await new Promise((done) => setTimeout(done, 150)); return r; };`;
/** Goes to a page and gives its text: all that it showed until it was loaded. */
export const visit = (page) => `const shown = new Set(); const look = () => shown.add(document.body.innerText); const o = new MutationObserver(look); await go('#/${page}'); look(); o.observe(document.body, { subtree: true, childList: true, characterData: true }); await until(() => !document.body.innerText.includes('Loading…')); await new Promise((r) => setTimeout(r, 250)); o.disconnect(); return { wide: document.documentElement.scrollWidth, text: [...shown].join('\\n') };`;

export const signIn = (email = 'admin@example.com', password = 'password123') => `await set(await until(() => field('Email')), '${email}'); await set(field('Password'), '${password}'); await click('button', 'Sign in'); await until(() => $('nav[aria-label=Main]'));`;

/** Three at a time: more of them slow each other down. */
export const all = (parts) => Promise.all([1, 2, 3].map(async () => { for (let next; (next = parts.shift()); ) await next(); }));
