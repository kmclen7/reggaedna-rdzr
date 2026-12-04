/* Dossier layout for artist pages, added on top of the built site. For the
   slugs in window.RD_DOSSIER (set by whatever loads this file: enhance.js, or
   the artist page itself), the tabbed deck is rebuilt as a single "archive
   file": profile, key figures, timeline, connections, sound and the full
   discography, all visible at once. Content is read from the deck the site
   renders, so nothing is typed twice; the deck stays in the page, hidden, and
   still drives the player. */
(() => {
  const root = document.getElementById('__nuxt');
  if (!root) return;

  const enabled = () => {
    const m = location.pathname.match(/^\/archive\/([^/]+)\/?$/);
    return m && (window.RD_DOSSIER || []).includes(m[1]) ? m[1] : null;
  };

  // --- small DOM helpers ---------------------------------------------------
  const $ = (sel, from = document) => from.querySelector(sel);
  const $$ = (sel, from = document) => [...from.querySelectorAll(sel)];
  const txt = n => (n ? n.textContent.replace(/\s+/g, ' ').trim() : '');
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  // A copy of the site's own markup (keeps citation and artist links working).
  function copyOf(n, tag = 'p', cls = '') {
    const out = el(tag, cls);
    if (n) [...n.childNodes].forEach(c => out.appendChild(c.cloneNode(true)));
    return out;
  }
  // Deck labels are stored in capitals ("KEY RECORDS"); titles read as words.
  const asTitle = s => (s && s === s.toUpperCase() ? s[0] + s.slice(1).toLowerCase() : s);
  function card(cls, kicker, title, code, i) {
    const c = el('section', `rdx-card ${cls}`);
    c.style.setProperty('--i', i);
    const head = el('header', 'rdx-card-head');
    const h = el('h2');
    if (kicker) h.appendChild(el('span', 'rdx-exhibit', kicker));
    h.appendChild(document.createTextNode(asTitle(title)));
    head.append(h, el('span', 'rdx-code', code));
    c.appendChild(head);
    return c;
  }

  // --- read the deck ------------------------------------------------------
  function read(deck, slug) {
    const scope = deck.parentElement;
    const pairs = list => {
      const out = [];
      for (let i = 0; i < list.length; i += 2) out.push([txt(list[i]), txt(list[i + 1])]);
      return out;
    };
    const sources = txt($('.deck-sources', scope.parentElement) || $('.deck-sources'));
    const music = txt($('#music-list .disc-head .muted'));
    const img = $('.hero-img img', deck);
    return {
      slug,
      name: txt($('.title-block h1', deck)),
      role: txt($('.title-block em', deck)),
      group: txt($('.deck-crumb .crumb-btn')) || txt($('.deck-crumb')),
      era: txt($('.side-title small', deck)),
      tagline: txt($('.side-title span', deck)),
      photo: img && { src: img.currentSrc || img.src, alt: img.alt, w: img.naturalWidth || 481, h: img.naturalHeight || 640 },
      credit: txt($('.deck-credit', scope)),
      facts: pairs($$('#deck-main .form > *', deck)),
      summary: $$('#deck-main .text-box', deck).map(b => $('p', b)).find(Boolean),
      stats: $$('#deck-main .stat', deck).map(s => [txt($('strong', s)), txt($('span', s))]),
      citeNote: txt($('#deck-story .cite-note', deck)),
      timeline: $$('#deck-story .tl-item', deck).map(t => [txt($('b', t)), $('p', t)]),
      likes: $$('#deck-story .likes > div', deck).map(d => [txt($('h2', d)), $$('span', d).map(txt)]),
      palette: $$('#deck-sound .palette span', deck).map(txt),
      records: $$('#deck-sound .mood', deck).map(m => [txt($('.yr', m)), txt($('b', m)), $('p', m)]),
      relations: $$('#deck-links .relation', deck).map(r => [txt($('.av', r)), $('h2', r), $('p', r)]),
      // The deck's own section labels and subheadings, e.g. "Profile / Facts".
      heads: Object.fromEntries(['main', 'story', 'sound', 'links'].map(k => {
        const h = $(`#deck-${k} .content-head`, deck);
        return [k, [txt(h && $('span', h)), txt(h && $('b', h))]];
      })),
      factsTitle: txt($('#deck-main .form-box h2', deck)),
      summaryTitle: txt($$('#deck-main .text-box h2', deck).pop()),
      timelineTitle: txt($('#deck-story .timeline h2', deck)),
      paletteTitle: txt($('#deck-sound .palette h2', deck)),
      // Full discography (the "Music" list the group link opens).
      disc: {
        kicker: txt($('#music-list .disc-head .gold')),
        title: txt($('#music-list .disc-head strong')),
        count: music,
        note: txt($('#music-list .disc-note')),
        groups: $$('#music-list .disc-grid > section').map(s => [
          txt($('h2', s)),
          $$('li', s).map(li => [txt($('b', li)), txt($('strong', li)), txt($('p', li))]),
        ]),
      },
      evidence: (sources.match(/Evidence:\s*([^·]+?)(?=\s*Last checked|$)/) || [])[1],
      checked: (sources.match(/Last checked\s+(\d{1,2} \w+ \d{4})/) || [])[1],
      titles: music,
    };
  }

  // --- build the dossier --------------------------------------------------
  function build(d) {
    const box = el('section', 'rdx');
    box.dataset.slug = d.slug;
    box.dataset.name = d.name;
    box.setAttribute('aria-labelledby', 'rdx-name');

    const strip = el('p', 'rdx-strip');
    strip.append(el('span', '', 'ReggaeDNA archive'), el('span', '', d.group ? `File · ${d.group}` : 'Artist file'), el('span', '', 'Sources cited'));
    box.appendChild(strip);

    // Masthead: name and file details.
    const mast = el('header', 'rdx-mast');
    const id = el('div');
    id.appendChild(el('p', 'rdx-label', ['Artist file', d.era].filter(Boolean).join(' · ')));
    const h1 = el('h1', '', d.name);
    h1.id = 'rdx-name';
    id.appendChild(h1);
    mast.appendChild(id);
    const meta = el('dl', 'rdx-meta');
    [['Era', d.group], ['Evidence', d.evidence], ['Last checked', d.checked], ['Discography', d.titles]]
      .filter(([, v]) => v)
      .forEach(([k, v]) => { const w = el('div'); w.append(el('dt', '', k), el('dd', '', v)); meta.appendChild(w); });
    if (meta.children.length) mast.appendChild(meta);
    box.appendChild(mast);

    const board = el('div', 'rdx-board');
    let i = 0;

    // Subject record: photo, role, summary, facts, roles and the player.
    const subject = card('rdx-subject', '', d.heads.main[0] || 'Profile', d.slug.toUpperCase(), i++);
    if (d.photo) {
      const fig = el('figure', 'rdx-frame');
      const img = el('img');
      Object.assign(img, { src: d.photo.src, alt: d.photo.alt, width: d.photo.w, height: d.photo.h, decoding: 'async' });
      fig.appendChild(img);
      fig.appendChild(el('span', 'rdx-scan'));
      if (d.tagline) fig.appendChild(el('span', 'rdx-stamp', d.tagline));
      if (d.era) fig.appendChild(el('span', 'rdx-frame-tag', d.era));
      subject.appendChild(fig);
      if (d.credit) subject.appendChild(el('p', 'rdx-credit', d.credit));
    }
    const copy = el('div', 'rdx-subject-copy');
    if (d.role) copy.appendChild(el('p', 'rdx-role', d.role));
    subject.appendChild(copy);
    if (d.facts.length) {
      subject.appendChild(el('h3', 'rdx-sub', d.factsTitle || d.heads.main[1] || 'Facts'));
      const dl = el('dl', 'rdx-facts');
      d.facts.forEach(([k, v]) => { const w = el('div'); w.append(el('dt', '', k), el('dd', '', v)); dl.appendChild(w); });
      subject.appendChild(dl);
    }
    if (d.summary) {
      subject.appendChild(el('h3', 'rdx-sub', d.summaryTitle || 'Summary'));
      const note = el('blockquote', 'rdx-note');
      note.appendChild(copyOf(d.summary));
      subject.appendChild(note);
    }
    d.likes.forEach(([label, items], n) => {
      if (!items.length) return;
      const g = el('div', 'rdx-tag-group');
      g.appendChild(el('h3', 'rdx-sub', label));
      const ul = el('ul', `rdx-tags${n ? ' rdx-tags--alt' : ''}`);
      items.forEach(t => ul.appendChild(el('li', '', t)));
      g.appendChild(ul);
      subject.appendChild(g);
    });
    subject.appendChild(buildPlayer());
    board.appendChild(subject);

    // Exhibit A: key figures.
    if (d.stats.length) {
      const c = card('rdx-figures', 'Exhibit A', 'Key figures', `${d.stats.length} on file`, i++);
      const ul = el('ul', 'rdx-stats');
      d.stats.forEach(([n, label]) => {
        const li = el('li');
        li.append(el('strong', '', n), el('span', '', label));
        ul.appendChild(li);
      });
      c.appendChild(ul);
      board.appendChild(c);
    }

    // Field log: the timeline, with its citations.
    if (d.timeline.length) {
      const c = card('rdx-log', d.heads.story[0] || 'Story', d.timelineTitle || 'Timeline', d.heads.story[1] || 'Chronological', i++);
      if (d.citeNote) c.appendChild(el('p', 'rdx-hint', d.citeNote));
      const ol = el('ol', 'rdx-timeline');
      d.timeline.forEach(([when, p]) => {
        const li = el('li');
        li.append(el('span', 'rdx-when', when), copyOf(p));
        ol.appendChild(li);
      });
      c.appendChild(ol);
      board.appendChild(c);
    }

    // Known associates.
    if (d.relations.length) {
      const c = card('rdx-assoc', d.heads.links[0] || 'Relations', d.heads.links[1] || 'Connections', `${d.relations.length} on file`, i++);
      const ul = el('ul', 'rdx-assoc-list');
      d.relations.forEach(([av, h2, p]) => {
        const li = el('li');
        const body = el('div');
        body.append(copyOf(h2, 'strong'), copyOf(p, 'p'));
        li.append(el('span', 'rdx-assoc-id', av), body);
        ul.appendChild(li);
      });
      c.appendChild(ul);
      board.appendChild(c);
    }

    // Exhibit B: sound and key records.
    if (d.palette.length || d.records.length) {
      const c = card('rdx-sound', d.heads.sound[0] || 'Sound', d.heads.sound[1] || 'Key records', `${d.records.length} on file`, i++);
      if (d.palette.length) {
        c.appendChild(el('h3', 'rdx-sub', d.paletteTitle || 'Sound'));
        const ul = el('ul', 'rdx-tags');
        d.palette.forEach(t => ul.appendChild(el('li', '', t)));
        c.appendChild(ul);
      }
      const ol = el('ol', 'rdx-records');
      d.records.forEach(([yr, title, note]) => {
        const li = el('li');
        const body = el('div');
        body.appendChild(el('strong', '', title));
        if (note && txt(note)) body.appendChild(copyOf(note));
        li.append(el('span', 'rdx-yr', yr), body);
        ol.appendChild(li);
      });
      c.appendChild(ol);
      board.appendChild(c);
    }

    // Exhibit B: the full discography.
    if (d.disc.groups.length) {
      const c = card('rdx-disc', 'Exhibit B', d.disc.title || 'Songs, albums and years', d.disc.count, i++);
      const grid = el('div', 'rdx-disc-grid');
      d.disc.groups.forEach(([title, items]) => {
        const sec = el('section');
        sec.appendChild(el('h3', 'rdx-sub', title));
        const ol = el('ol', 'rdx-disc-list');
        items.forEach(([yr, name, note]) => {
          const li = el('li');
          const body = el('div');
          body.appendChild(el('strong', '', name));
          if (note) body.appendChild(el('p', '', note));
          li.append(el('span', 'rdx-yr', yr), body);
          ol.appendChild(li);
        });
        sec.appendChild(ol);
        grid.appendChild(sec);
      });
      c.appendChild(grid);
      if (d.disc.note) c.appendChild(el('p', 'rdx-hint rdx-disc-note', d.disc.note));
      board.appendChild(c);
    }

    box.appendChild(board);
    return box;
  }

  // --- player ---------------------------------------------------------------
  // The deck's own play button stays the source of truth. A video (YouTube) is
  // opened through it, its embed address taken, and the deck's player closed
  // again so the video plays here instead; an audio preview (enhance.js) just
  // plays, and its state is mirrored.
  function buildPlayer() {
    const p = el('div', 'rdx-player');
    p.innerHTML =
      '<h3 class="rdx-sub">Listening room</h3>' +
      '<div class="rdx-player-row"><button type="button" class="rdx-play" aria-pressed="false">' +
      '<span class="rdx-play-icon" aria-hidden="true"></span><span class="rdx-play-label">Play</span></button>' +
      '<div class="rdx-track"><strong></strong><span></span></div></div>' +
      '<p class="rdx-status" aria-live="polite"></p><div class="rdx-media"></div>';
    $('.rdx-play', p).addEventListener('click', toggle);
    return p;
  }

  const origPlay = () => $('main .deck .controls .play');
  const isVideo = b => b && b.getAttribute('aria-controls') === 'deck-listen';

  function waitFor(fn, ms = 2500) {
    return new Promise(resolve => {
      const t0 = performance.now();
      (function tick() {
        const v = fn();
        if (v || performance.now() - t0 > ms) resolve(v);
        else requestAnimationFrame(tick);
      })();
    });
  }

  async function toggle() {
    const box = $('main .rdx');
    const b = origPlay();
    if (!box || !b) return;
    const media = $('.rdx-media', box);
    if (!isVideo(b)) { b.click(); return; }
    if (media.firstChild) { media.replaceChildren(); sync(); return; }
    const btn = $('.rdx-play', box);
    btn.disabled = true;
    if (b.getAttribute('aria-expanded') !== 'true') b.click();
    const frame = await waitFor(() => $('main #deck-listen iframe'));
    const src = frame && frame.src;
    // The deck's note on the recording, with its "Open on YouTube" link.
    const note = $('main #deck-listen p');
    const caption = note && note.cloneNode(true);
    if (caption) $$('button', caption).forEach(n => n.remove());
    if (b.getAttribute('aria-expanded') === 'true') b.click();
    btn.disabled = false;
    if (!src) { setStatus(box, 'The player could not be opened.'); return; }
    const iframe = el('iframe');
    Object.assign(iframe, { src, title: frame.title || txt($('.rdx-track strong', box)), allowFullscreen: true });
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    const wrap = el('div', 'rdx-media-frame');
    wrap.appendChild(iframe);
    media.appendChild(wrap);
    if (caption) { caption.className = 'rdx-media-note'; media.appendChild(caption); }
    sync();
  }

  function setStatus(box, s) { const n = $('.rdx-status', box); if (n.textContent !== s) n.textContent = s; }

  // Keep the dossier player in step with the deck's track and state.
  function sync() {
    const box = $('main .rdx');
    if (!box) return;
    const b = origPlay();
    const track = $('main .deck .controls .track');
    const title = txt(track && $('b', track));
    const sub = txt(track && $('.track-sub', track));
    const strong = $('.rdx-track strong', box);
    const span = $('.rdx-track span', box);
    if (strong.textContent !== title) strong.textContent = title;
    if (span.textContent !== sub) span.textContent = sub;
    const btn = $('.rdx-play', box);
    btn.hidden = !b;
    const on = isVideo(b)
      ? !!$('.rdx-media', box).firstChild
      : /PLAYING/i.test(txt($('main .deck .controls .signal span b')));
    if (btn.getAttribute('aria-pressed') !== String(on)) {
      btn.setAttribute('aria-pressed', String(on));
      $('.rdx-play-label', btn).textContent = on ? (isVideo(b) ? 'Close' : 'Pause') : 'Play';
      btn.setAttribute('aria-label', `${on ? (isVideo(b) ? 'Close the player for' : 'Pause') : 'Play'} ${title}`);
    }
    box.classList.toggle('is-playing', on);
    setStatus(box, b ? `Sound: ${on ? 'playing' : 'paused'}` : '');
  }

  // --- mount / unmount ----------------------------------------------------
  let revealed = '';
  function update() {
    const slug = enabled();
    const old = $('main .rdx');
    const deck = $('main .deck');
    const name = deck && txt($('.title-block h1', deck));
    if (old && (!slug || !deck || old.dataset.slug !== slug || old.dataset.name !== name)) old.remove();
    document.documentElement.classList.toggle('rd-dossier', !!(slug && deck));
    if (!slug || !deck || !name) return;
    if (!$('main .rdx')) {
      const box = build(read(deck, slug));
      deck.insertAdjacentElement('beforebegin', box);
      // Reveal once per profile, not on every rebuild after a re-render.
      if (revealed !== slug) {
        revealed = slug;
        box.classList.add('rdx-enter');
        requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('rdx-in')));
      }
    }
    sync();
  }

  function start() {
    update();
    let queued = false;
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; update(); });
    }).observe(root, { childList: true, subtree: true, characterData: true });
  }

  // Build only after the site has hydrated, so the added file is not undone.
  const t0 = Date.now();
  (function wait() {
    if (root.__vue_app__ || Date.now() - t0 > 8000) start();
    else setTimeout(wait, 50);
  })();
})();
