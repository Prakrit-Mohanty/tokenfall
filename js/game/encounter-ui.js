// The glitch battle screen: the 3D arena (encounter-arena.js) behind two info plates (the glitch's muddle, TOKEN-1's accuracy), and a
// bottom band with a message box and four coloured answer buttons. Also the "!" that pops over a colleague who spots you, the cards
// and the Glitch Log. Takes the keys while open. The world is not drawn while the arena covers it. encounter.js runs the battle.
// Browser: window.EncounterUI.
(function () {
  const ADVANCE = [' ', 'Enter', 'e', 'E'];
  const TYPE_MS = 18;
  const REVEAL_MS = 650;
  const BOX_IN_MS = REVEAL_MS + 150;
  const READY_MS = REVEAL_MS + 200;

  const animate = (el, props) => window.Token1UI.animate(el, props);
  const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stageColor = (accuracy) => `var(--t1-s${window.Token1Meter.stage({ accuracy })})`;

  const create = () => {
    const Models = window.ArenaModels, ui = document.getElementById('ui'), root = document.createElement('div'), mark = document.createElement('div');
    root.id = 'enc'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-live', 'polite');
    mark.className = 'enc-mark'; mark.textContent = '!'; mark.style.display = 'none';
    ui.append(root, mark);

    let live = false, onKey = null, typing = null, full = '', glitch = null, sayEl = null, arena = null, coverAt = 0, covering = false;
    const $ = (sel) => root.querySelector(sel);

    const bars = (acc, muddle) => {
      const a = $('.enc-bar.acc > i'); a.style.width = acc + '%'; a.style.background = stageColor(acc); $('.enc-av').textContent = acc + '%';
      $('.enc-bar.muddle > i').style.width = muddle + '%'; $('.enc-mv').textContent = muddle + '%';
    };

    const build = ({ acc, place, who }) => {
      root.setAttribute('aria-label', `Glitch battle: ${glitch.name}`);
      root.innerHTML = `<div class="enc-sky"></div>
        <div class="enc-plate foe"><div class="enc-nm">${glitch.name}</div><div class="enc-bar muddle"><i></i></div><div class="enc-sub"><span>Muddle</span><span class="enc-mv"></span></div></div>
        <div class="enc-plate me"><div class="enc-nm">TOKEN-1</div><div class="enc-bar acc"><i></i></div><div class="enc-sub"><span>Accuracy</span><span class="enc-av"></span></div></div>
        <div class="enc-box"><span class="enc-who"></span><div class="enc-say"></div><div class="enc-moves"></div><div class="enc-next">${place} · press <kbd>Space</kbd> ▸</div></div>
        <div class="enc-reward"></div>`;
      sayEl = $('.enc-say'); bars(acc, 100);
      try {
        arena = window.EncounterArena.open({ mount: $('.enc-sky'), root, shape: glitch.sprite, who });
      } catch (err) {
        arena = null; console.error('Glitch battle: the 3D arena could not start, the battle goes on without it', err);
      }
    };

    const finishTyping = () => { clearInterval(typing); typing = null; sayEl.innerHTML = full; };

    const type = (html) => {
      full = html; clearInterval(typing);
      if (reduced()) { sayEl.innerHTML = html; return; }
      const plain = html.replace(/<[^>]+>/g, ''); let n = 0;
      typing = setInterval(() => { n += 2; if (n >= plain.length) finishTyping(); else sayEl.textContent = plain.slice(0, n); }, TYPE_MS);
    };

    // who: 'foe' | 't1' | 'nar'; next() runs when the player presses Space / Enter / E or clicks
    const say = (who, html, next) => {
      const tag = $('.enc-who');
      tag.className = `enc-who ${who}`; tag.textContent = who === 'foe' ? glitch.name.toUpperCase() : who === 't1' ? 'TOKEN-1' : '';
      $('.enc-moves').replaceChildren(); $('.enc-next').style.visibility = '';
      type(html);
      onKey = (e) => {
        if (!ADVANCE.includes(e.key)) return;
        if (typing) { finishTyping(); return; }
        onKey = null; next();
      };
    };

    // four answer moves; keys 1-4 or a click picks one
    const ask = (stem, opts, pick) => {
      const tag = $('.enc-who'); tag.className = 'enc-who foe'; tag.textContent = glitch.name.toUpperCase();
      clearInterval(typing); typing = null; sayEl.textContent = stem; $('.enc-next').style.visibility = 'hidden';
      const box = $('.enc-moves'); box.replaceChildren();
      const choose = (i) => { onKey = null; box.querySelectorAll('button').forEach((b) => (b.disabled = true)); pick(opts[i]); };
      opts.forEach((o, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'enc-move'; b.innerHTML = `<kbd>${i + 1}</kbd> `; b.append(o.text);
        b.addEventListener('click', (e) => { e.stopPropagation(); choose(i); }); box.appendChild(b);
      });
      onKey = (e) => { const i = Number(e.key) - 1; if (i >= 0 && i < opts.length) choose(i); };
    };

    const floatAt = (text, good) => {
      const r = $('.enc-bar.acc').getBoundingClientRect(), u = root.getBoundingClientRect(), el = document.createElement('div');
      el.className = `enc-float ${good ? 'good' : 'bad'}`; el.textContent = text; el.style.left = r.left - u.left + r.width / 2 + 'px'; el.style.top = r.top - u.top - 10 + 'px';
      root.appendChild(el);
      animate(el, { translateY: -50, opacity: [1, 0], duration: 1000, ease: 'outQuad', onComplete: () => el.remove() });
    };

    const hit = ({ correct, acc, prevAcc, muddle }) => {
      if (arena) arena.hit(correct ? 'foe' : 'me');
      const d = acc - prevAcc;
      if (d) floatAt(d > 0 ? `+${d}%` : `−${-d}%`, d > 0);
      bars(acc, muddle);
    };

    const calm = () => { if (arena) arena.calm(); };

    // spec: { kicker, icon: text or a canvas, title, lines: [html], slots: [true/false per slot] }
    const fillCard = (r, { kicker, icon, title, lines, slots }) => {
      r.innerHTML = `<div class="k">${kicker}</div><div class="enc-chip"></div><h2>${title.toUpperCase()}</h2>${lines.map((l, i) => `<p class="${i ? 'enc-lesson' : ''}">${l}</p>`).join('')}
        <div class="enc-slots">${slots.map((got) => `<span class="${got ? 'got' : ''}"></span>`).join('')}</div><div class="enc-foot">press <kbd>Space</kbd> ▸</div>`;
      if (typeof icon === 'string') r.querySelector('.enc-chip').textContent = icon; else r.querySelector('.enc-chip').appendChild(icon);
      r.classList.add('on');
      animate(r, { scale: [.6, 1], opacity: [0, 1], duration: 500, ease: 'outBack' });
    };

    const card = (spec, next) => {
      const r = $('.enc-reward'); fillCard(r, spec);
      onKey = (e) => { if (ADVANCE.includes(e.key)) { onKey = null; r.classList.remove('on'); next(); } };
    };

    // a card on its own, over the world (a part won back after a minigame)
    const cardAlone = (spec, done) => {
      root.innerHTML = '<div class="enc-dim"></div><div class="enc-reward"></div>'; root.style.opacity = '';
      live = true; root.classList.add('live'); addEventListener('keydown', keys, true);
      fillCard($('.enc-reward'), spec);
      onKey = (e) => { if (ADVANCE.includes(e.key)) { onKey = null; close(done); } };
    };

    // the Glitch Log: every glitch, the beaten ones with their sprite, mistake and lesson
    const book = (entries, done) => {
      const got = entries.filter((e) => e.caught).length;
      root.innerHTML = `<div class="enc-dim"></div><div class="enc-book" role="document"><div class="k">GLITCH LOG · ${got} / ${entries.length}</div><h2>GLITCHES YOU HAVE MET</h2>
        <div class="enc-pages">${entries.map((e) => `<div class="enc-page${e.caught ? '' : ' unknown'}" data-id="${e.id}"><div class="enc-pic"></div><div><b>${e.caught ? e.name : '???'}</b>
          <span>${e.caught ? e.mistake : 'Not met yet'}</span>${e.caught ? `<i>${e.lesson}</i>` : ''}</div></div>`).join('')}</div><div class="enc-foot">press <kbd>G</kbd> or <kbd>Esc</kbd> to close</div></div>`;
      entries.forEach((e) => root.querySelector(`.enc-page[data-id="${e.id}"] .enc-pic`).appendChild(Models.icon(e.sprite, 2.4)));
      live = true; root.classList.add('live'); addEventListener('keydown', keys, true);
      animate(root.querySelector('.enc-book'), { scale: [.92, 1], opacity: [0, 1], duration: 260, ease: 'outQuad' });
      onKey = (e) => { if (['g', 'G', 'Escape', ' ', 'Enter', 'e', 'E'].includes(e.key)) { onKey = null; close(done); } };
    };

    const keys = (e) => {
      if (!live) return;
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat && onKey) onKey(e);
    };
    root.addEventListener('click', () => { if (onKey) onKey({ key: ' ' }); });

    const open = (setup, ready) => {
      glitch = setup.glitch; build(setup); live = true; onKey = null; root.classList.add('live');
      addEventListener('keydown', keys, true);
      animate($('.enc-sky'), { clipPath: ['circle(0% at 50% 50%)', 'circle(80% at 50% 50%)'], duration: REVEAL_MS, ease: 'inOutQuad' });
      animate($('.enc-box'), { opacity: [0, 1], translateY: [40, 0], duration: 350, delay: BOX_IN_MS, ease: 'outQuad' });
      clearTimeout(coverAt); coverAt = setTimeout(() => cover(true), reduced() ? 0 : REVEAL_MS);
      setTimeout(ready, reduced() ? 0 : READY_MS);
    };

    // while the arena fills the screen the world behind it is not drawn (its logic keeps running)
    const cover = (on) => {
      const TF = window.TokenFall;
      if (!TF || on === covering) return;
      covering = on; TF.worldCovers += on ? 1 : -1;
    };

    const close = (done) => {
      live = false; onKey = null; clearInterval(typing); typing = null; removeEventListener('keydown', keys, true);
      clearTimeout(coverAt); cover(false);
      if (arena) { arena.close(); arena = null; }
      animate(root, { opacity: [1, 0], duration: 350, onComplete: () => { root.classList.remove('live'); root.style.opacity = ''; root.innerHTML = ''; done(); } });
    };

    // p: a screen point { x, y, ok } over the colleague's head, or null to hide
    const showMark = (p) => {
      mark.style.display = p && p.ok ? '' : 'none';
      if (p) { mark.style.left = p.x + 'px'; mark.style.top = p.y + 'px'; }
    };

    return { open, close, say, ask, hit, calm, card, cardAlone, book, showMark, sprite: (kind, scale) => Models.icon(kind, scale), active: () => live };
  };

  window.EncounterUI = { create };
})();
