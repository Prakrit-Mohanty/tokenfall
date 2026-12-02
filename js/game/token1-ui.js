// TOKEN-1's on-screen parts: the HUD portrait with its accuracy ring, a speech bubble over its head, the welcome/help
// card (takes the keys until closed; with actions, only their keys), the "!" over its head, result toasts (never take the keys, so they can show over a minigame), floating
// +/- numbers, and the fly-off / fly-back between the world and the HUD. DOM only; token1.js decides what to show.
(function () {
  const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animate = (el, props) => {
    if (window.anime && !REDUCED) return window.anime.animate(el, props);
    if (props.onComplete) props.onComplete();
    return null;
  };

  const FACE = [['#ff6a5a', false], ['#ff6a5a', false], ['#ffd27a', true], ['#ffd27a', true], ['#7ff0c0', true]];

  const PORTRAIT = { size: 128, from: [.5, 1.95, 2.7], at: [0, 1.72, 0] };
  let portrait = null, portraitWarned = false;

  // his 3D head (js/models/token1-bot.js), rendered once from a copy taken out of the world; the pixel face stands in if WebGL is unavailable.
  // The copy shares the lobby TOKEN-1's materials, so the snapshot keeps it.
  const face = (px, stage) => {
    try {
      if (!portrait) {
        const parts = token1Bot(0, 0); parts.g.parent.remove(parts.g);
        portrait = window.ModelSnapshot.take(window.THREE, parts.g, { w: PORTRAIT.size, h: PORTRAIT.size, from: PORTRAIT.from, at: PORTRAIT.at, keep: true });
        parts.g.visible = false;
      }
      const c = window.ModelSnapshot.copy(portrait, px, px); c.style.imageRendering = 'auto';
      return c;
    } catch (err) {
      if (!portraitWarned) console.warn('TOKEN-1 portrait: 3D picture unavailable, using the pixel face', err);
      portraitWarned = true;
      return pixelFace(px, stage);
    }
  };

  const pixelFace = (px, stage) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), [eye, steady] = FACE[stage] || FACE[0];
    c.width = c.height = 16; c.style.width = c.style.height = px + 'px';
    g.fillStyle = '#e8e4dc'; g.fillRect(2, 4, 12, 10); g.fillStyle = '#888'; g.fillRect(7, 1, 2, 3); g.fillStyle = '#ffb347'; g.fillRect(6, 0, 4, 2);
    g.fillStyle = '#122'; g.fillRect(3, 6, 10, 6); g.fillStyle = eye;
    g.fillRect(4, 7, 2, 2); g.fillRect(6, 10, 4, 1);
    if (steady) g.fillRect(10, 7, 2, 2); else g.fillRect(10, 8, 2, 1);
    if (stage >= 4) { g.fillRect(5, 9, 1, 1); g.fillRect(10, 9, 1, 1); }
    return c;
  };

  const create = () => {
    const root = document.createElement('div'); root.id = 't1';
    const hud = document.createElement('div'), bub = document.createElement('div'), layer = document.createElement('div');
    hud.className = 't1-hud panel'; hud.tabIndex = 0; hud.setAttribute('role', 'button');
    root.append(layer, hud, bub); document.getElementById('ui').appendChild(root);

    let onIcon = () => {}, card = null, cardClose = null, toastEl = null, toastT = 0, bubT = 0;
    // a click lets go of focus straight away, and only Enter works it from the keyboard: Space is always the jump, never 'send TOKEN-1 away'
    hud.addEventListener('click', () => { onIcon(); hud.blur(); });
    hud.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); onIcon(); } });

    const setHud = ({ accuracy, stage, stageName, away }) => {
      hud.className = `t1-hud panel s${stage}${away ? ' t1-away' : ''}`;
      hud.setAttribute('aria-label', `TOKEN-1, accuracy ${accuracy} percent. ${away ? 'Call it back' : 'Send it away'}`);
      hud.innerHTML = `<div class="t1-ring" style="--t1-p:${accuracy}"><div></div></div><div><div class="t1-name">TOKEN-1</div><div class="t1-pct">${accuracy}%</div><div class="t1-st">${stageName} · accuracy</div></div>`;
      hud.querySelector('.t1-ring > div').appendChild(face(34, stage));
    };

    const say = (html, ms = 4200) => { bub.innerHTML = `<div class="t1-bub panel">${html}</div>`; clearTimeout(bubT); bubT = setTimeout(() => (bub.innerHTML = ''), ms); };
    const hideSay = () => { clearTimeout(bubT); bub.innerHTML = ''; };
    const placeSay = (p) => { const el = bub.firstChild; if (!el) return; el.style.display = p.ok ? '' : 'none'; el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; };

    let cardActions = null;
    const onCardKey = (e) => {
      e.preventDefault(); e.stopPropagation();
      if (e.repeat) return;
      if (!cardActions) { closeCard(); return; }
      const hit = cardActions.find((a) => a.key === e.key);
      if (hit) closeCard(hit.act); else if (e.key === 'Escape') closeCard();   // Esc always closes (a card whose Esc means something, the mission's "Not now", has it as its own action)
    };
    // a card without buttons also closes on a left click anywhere (any key closes it too); one with buttons waits for a choice (Esc or Enter)
    const onCardClick = (e) => { if (e.button !== 0 || cardActions) return; e.preventDefault(); e.stopPropagation(); closeCard(); };
    const closeCard = (then) => {
      if (!card) return;
      removeEventListener('keydown', onCardKey, true); removeEventListener('mousedown', onCardClick, true);
      const el = card, done = cardClose; card = null; cardClose = null; cardActions = null;
      animate(el, { opacity: 0, duration: 160, ease: 'inQuad', onComplete: () => el.remove() });
      if (typeof then === 'function') then();
      if (done) done();
    };
    const showCard = (title, html, onClose, actions, kicker) => {
      if (card) closeCard();
      card = document.createElement('div'); card.className = 't1-card panel'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', title);
      const foot = actions
        ? `<div class="t1-btns">${actions.map((a, i) => `<button type="button" class="t1-btn${a.primary ? ' t1-primary' : ''}" data-i="${i}">${a.label} <kbd>${a.key === 'Enter' ? '⏎' : 'Esc'}</kbd></button>`).join('')}</div>`
        : '<div class="t1-foot">press any key or click ▸</div>';
      card.innerHTML = `${kicker ? `<div class="t1-kicker">${kicker}</div>` : ''}<h2>${title}</h2><div class="t1-line"></div><div class="t1-body">${html}</div>${foot}`;
      cardActions = actions || null; cardClose = onClose || null;
      if (actions) card.querySelectorAll('.t1-btn').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); closeCard(actions[+b.dataset.i].act); }));
      root.appendChild(card); addEventListener('keydown', onCardKey, true); addEventListener('mousedown', onCardClick, true);
      const primary = card.querySelector('.t1-primary'); if (primary) primary.focus({ preventScroll: true });
      animate(card, { opacity: [0, 1], scale: [.96, 1], duration: 260, ease: 'outQuad' });
    };

    const markEl = document.createElement('div'); markEl.className = 't1-mark'; markEl.textContent = '!'; markEl.style.display = 'none'; layer.appendChild(markEl);
    const mark = (on) => { markEl.style.display = on ? '' : 'none'; };
    const placeMark = (p) => { if (markEl.style.display === 'none') return; markEl.style.left = p.x + 'px'; markEl.style.top = (p.y - 26 + Math.sin(performance.now() / 260) * 5) + 'px'; markEl.style.visibility = p.ok ? '' : 'hidden'; };
    const showHud = (on) => { hud.style.display = on ? '' : 'none'; };

    const closeToast = (fast) => {
      const el = toastEl;
      if (!el) return;

      toastEl = null; clearTimeout(toastT);
      if (fast) el.remove(); else animate(el, { opacity: 0, duration: 200, onComplete: () => el.remove() });
    };
    const toast = (title, html, ms = 5200) => {
      closeToast(true);
      const el = toastEl = document.createElement('div'); el.className = 't1-toast panel'; el.setAttribute('role', 'status');
      el.innerHTML = `<button type="button" class="t1-x" aria-label="Close">✕</button><h2>${title}</h2><div class="t1-line"></div>${html}`; root.appendChild(el);
      el.querySelector('.t1-x').addEventListener('click', (e) => { e.stopPropagation(); closeToast(); });
      animate(el, { opacity: [0, 1], translateY: [-8, 0], duration: 260, ease: 'outQuad' });
      toastT = setTimeout(() => closeToast(), ms);
    };

    const float = (text, good, p) => {
      const el = document.createElement('div'); el.className = `t1-float ${good ? 't1-good' : 't1-bad'}`; el.textContent = text;
      el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; layer.appendChild(el);
      animate(el, { top: p.y - 54, opacity: [1, 0], duration: 1100, ease: 'outQuad', onComplete: () => el.remove() });
      setTimeout(() => el.remove(), 1600);
    };

    const iconPoint = () => { const r = hud.getBoundingClientRect(); return { x: r.left + 40, y: r.top + 40, ok: true }; };

    const fly = (from, to, stage, onDone) => {
      const el = document.createElement('div'); el.className = 't1-ghost'; el.appendChild(face(40, stage)); layer.appendChild(el);
      el.style.left = from.x + 'px'; el.style.top = from.y + 'px';
      animate(el, { left: [from.x, to.x], top: [from.y, to.y], rotate: [0, -20], duration: 620, ease: 'inOutQuad', onComplete: () => { el.remove(); if (onDone) onDone(); } });
    };
    const bump = () => animate(hud, { scale: [1.18, 1], duration: 420, ease: 'outBack' });

    return { setHud, showHud, onIconClick: (fn) => (onIcon = fn), say, hideSay, placeSay, showCard, closeCard, cardOpen: () => !!card, toast, closeToast, float, iconPoint, fly, bump, face, mark, placeMark };
  };

  window.Token1UI = { create, animate };
})();
