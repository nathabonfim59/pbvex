// @ts-check
// What the pages can do beyond being read: search, copying, light or dark, and the place in the outline.
// They are complete without it, so what needs it is hidden until it runs.
{
  const root = new URL('.', /** @type {HTMLScriptElement} */ (document.currentScript).src);
  /** @template {HTMLElement} T @param {string} s @param {ParentNode} [from] @returns {T[]} */
  const all = (s, from = document) => /** @type {any} */ ([...from.querySelectorAll(s)]);

  /** @type {{ page: string, at: string, title: string, text: string }[] | undefined} */
  let index;
  /** @type {HTMLDialogElement | undefined} */
  let dialog;

  /** @param {string} asked */
  function find(asked) {
    const words = asked.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length || !index) return [];
    return index
      .map((e) => {
        const guide = !e.at.includes('reference/');
        const [title, page, text] = [e.title.toLowerCase(), e.page.toLowerCase(), e.text.toLowerCase()];
        let score = 0;
        for (const w of words) {
          const here = title === w ? 12 : title.startsWith(w) ? 8 : title.includes(w) ? 5 : page.includes(w) ? 3 : Math.min(text.split(w).length - 1, 4);
          if (!here) return { e, score: 0 };
          score += here;
        }
        // A guide says more than a signature, and a page more than one of its parts.
        return { e, score: score + (guide ? 4 : 0) + (e.at.includes('#') ? 0 : 1) };
      })
      .filter((r) => r.score)
      .sort((a, b) => b.score - a.score)
      // Packages pass on names of others. The first one is enough.
      .filter((r, i, sorted) => sorted.findIndex((o) => o.e.title === r.e.title && (o === r || o.e.at.includes('reference/'))) === i)
      .slice(0, 12)
      .map((r) => r.e);
  }

  /** The words around the first match. @param {string} text @param {string} asked */
  function around(text, asked) {
    const at = text.toLowerCase().indexOf(asked.toLowerCase().split(/\s+/)[0] ?? '');
    const from = at > 40 ? text.indexOf(' ', at - 40) + 1 : 0;
    return (from ? '… ' : '') + text.slice(from, from + 140);
  }

  function make() {
    const d = document.createElement('dialog');
    d.className = 'search';
    d.setAttribute('aria-label', 'Search the documentation');
    d.innerHTML = '<input type="search" aria-label="Search" placeholder="Search the documentation" autocomplete="off" spellcheck="false"><div role="status"></div>';
    const input = /** @type {HTMLInputElement} */ (d.querySelector('input'));
    const out = /** @type {HTMLElement} */ (d.querySelector('div'));
    out.style.cssText = 'overflow-y: auto';
    const show = () => {
      const asked = input.value.trim();
      const found = find(asked);
      if (found.length) {
        const ul = document.createElement('ul');
        for (const e of found) {
          const a = document.createElement('a');
          a.href = new URL(`docs/${e.at}`, root).href;
          const [name, more] = [document.createElement('b'), document.createElement('small')];
          name.textContent = e.title;
          more.textContent = [e.page === e.title ? '' : e.page, around(e.text, asked)].filter(Boolean).join(' · ');
          a.append(name, more);
          ul.append(document.createElement('li'));
          ul.lastElementChild?.append(a);
        }
        out.replaceChildren(ul);
      } else {
        const p = document.createElement('p');
        p.textContent = !asked ? 'Try “index”, “upload” or “--appUrl”.' : index ? `Nothing about “${asked}”.` : 'Loading…';
        out.replaceChildren(p);
      }
    };
    input.addEventListener('input', show);
    d.addEventListener('keydown', (e) => {
      const links = all('a', d);
      const at = links.indexOf(/** @type {any} */ (document.activeElement));
      if (e.key === 'ArrowDown') (links[at + 1] ?? links[0])?.focus();
      else if (e.key === 'ArrowUp') (links[at - 1] ?? input).focus();
      else if (e.key === 'Enter' && document.activeElement === input) links[0]?.click();
      else return;
      e.preventDefault();
    });
    // The dialog has no padding, so a click on it is one beside it. A link may lead to a place on this page.
    d.addEventListener('click', (e) => { if (e.target === d || /** @type {Element} */ (e.target).closest('a')) d.close(); });
    document.body.append(d);
    fetch(new URL('search.json', root)).then((r) => r.json()).then((all) => { index = all; show(); }).catch(() => { out.textContent = ''; const p = document.createElement('p'); p.textContent = 'The search could not be loaded. Close it and try again.'; out.append(p); dialog = undefined; d.addEventListener('close', () => d.remove()); });
    show();
    return d;
  }
  const search = () => { dialog ??= make(); if (!dialog.open) dialog.showModal(); dialog.querySelector('input')?.select(); };

  document.addEventListener('keydown', (e) => {
    const typing = /** @type {Element} */ (e.target).closest?.('input, textarea, select');
    if ((e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) {
      e.preventDefault();
      search();
    }
  });

  const dark = () => (document.documentElement.dataset.look || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
  document.addEventListener('click', async (e) => {
    const b = /** @type {Element} */ (e.target).closest('button');
    if (b?.matches('[data-search]')) search();
    if (b?.matches('[data-look]')) {
      const look = dark() ? 'light' : 'dark';
      document.documentElement.dataset.look = look;
      try { localStorage.setItem('look', look); } catch {}
    }
    if (b?.matches('[data-copy]')) {
      const text = b.dataset.copy || b.closest('figure')?.querySelector('pre')?.textContent || '';
      const name = /** @type {HTMLElement} */ (b.querySelector('span'));
      try { await navigator.clipboard.writeText(text); name.textContent = 'Copied'; } catch { name.textContent = 'Select it'; }
      setTimeout(() => (name.textContent = 'Copy'), 2000);
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    for (const b of all('[data-search], [data-look], [data-copy]')) b.hidden = false;
    if (/Mac|iPhone|iPad/.test(navigator.platform)) for (const k of all('[data-search] kbd')) k.textContent = '⌘ K';

    // The page one is on can be far down in the list.
    /** @param {HTMLElement | undefined} a */
    const show = (a) => {
      const box = /** @type {HTMLElement | null | undefined} */ (a?.closest('nav, aside'));
      if (!a || !box) return;
      const [at, view] = [a.getBoundingClientRect(), box.getBoundingClientRect()];
      if (at.top < view.top + 40 || at.bottom > view.bottom - 40) box.scrollTop += at.top - view.top - view.height / 2;
    };
    const pages = document.getElementById('all-pages');
    show(all('#all-pages [aria-current]')[0]);
    pages?.addEventListener('toggle', () => show(all('[aria-current]', pages)[0]));

    // The part that is being read is the last one whose heading has gone by.
    const links = all('[data-outline] a');
    const heads = links.map((a) => document.getElementById(decodeURIComponent(/** @type {any} */ (a).hash.slice(1))));
    if (!links.length) return;
    let waits = false;
    const mark = () => {
      waits = false;
      const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      const at = end ? heads.length - 1 : heads.findLastIndex((h) => h && h.getBoundingClientRect().top < 140);
      links.forEach((a, i) => (i === at ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
      show(links[at]);
    };
    addEventListener('scroll', () => { if (!waits) { waits = true; requestAnimationFrame(mark); } }, { passive: true });
    mark();
  });
}
