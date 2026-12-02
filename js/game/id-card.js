// The ID card: a small card button under TOKEN-1's panel (or I) opens your Calfus ID, with your route of office stickers beside it: the stops
// you have stamped, the next one glowing with where to go, the rest locked. The first time you are free in the world it opens by itself and
// TOKEN-1 explains it; winning a stop's minigame opens it again with the new sticker thumping on. Which game stamps which stop: route.js.
// Classic script: window.IdCard; index.html installs it. Styles: css/id-card.css.
(function () {
  const STORE = { won: window.Route.STORE_WON, seen: 'tf.idcard.seen', fresh: 'tf.idcard.fresh' };
  const FREE_FOR_MS = 1200;
  const TICK_MS = 400;
  const TILT = [-7, 5, -4, 8];

  const read = (k) => { try { return localStorage.getItem(k); } catch (err) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch (err) { console.warn('ID card could not save', k, err); } };

  const install = (TF) => {
    const R = window.Route, S = window.IdCardStickers, ui = document.getElementById('ui');
    let won = R.loadWon(read(STORE.won)), fresh = read(STORE.fresh) === '1', seen = read(STORE.seen) === '1';
    let open = false, holding = false, portrait = '', pending = null, freeSince = 0, introRunning = false;

    const btn = document.createElement('button'); btn.id = 'idc-btn'; btn.type = 'button';
    btn.setAttribute('aria-label', 'Your ID card: where to go next (I)'); btn.innerHTML = `${S.ICON}<span class="k">I</span><span class="new">!</span>`;
    const layer = document.createElement('div'); layer.id = 'idc'; layer.hidden = true; layer.setAttribute('role', 'dialog'); layer.setAttribute('aria-label', 'Your ID card');
    ui.append(btn, layer);

    const who = () => { const id = TF.hero && TF.hero.name, c = window.CHARS && window.CHARS[id]; return { id, name: c ? c.name : 'Explorer' }; };
    const empId = (id) => `TF-${String(4021 + [...String(id || '')].reduce((n, ch) => n + ch.charCodeAt(0), 0)).padStart(5, '0')}`;
    const mapOpen = () => { const m = document.querySelector('.wm-back'); return !!m && !m.hidden; };
    const free = () => !TF.talking && !TF.locked && !TF.traveling && ui.dataset.play !== '1' && !mapOpen() && !document.querySelector('#enc.live');

    const slot = (s, i, done, thump) => {
      const st = R.statusOf(i, done), cls = `idc-slot ${st}${i === thump ? ' thump' : ''}`;
      if (st === 'done') return `<div class="${cls}" style="--r:${TILT[i]}deg">${S.sticker(s.id, 68)}<span>${s.name}</span></div>`;
      const inner = st === 'next' ? S.sticker(s.id, 68) : S.LOCK;
      return `<div class="${cls}"><div class="ghost" style="width:68px;height:68px">${inner}</div><span>${s.name}</span></div>`;
    };
    const nextLine = (p) => {
      if (!p.next) return 'Every office visited. Route complete!';
      const game = p.next.gameName ? `Win ${p.next.gameName} there.` : 'Its minigame is on its way.';
      return `<b>Next: ${p.next.name}</b>, ${p.next.how}. ${game}`;
    };
    const render = (thump = -1) => {
      const p = R.progress(won), me = who();
      const face = portrait ? `<img src="${portrait}" alt="">` : `<b>${me.name[0]}</b>`;
      const bars = Array.from({ length: 34 }, (_, i) => `<i style="width:${[1, 2, 1, 3, 1, 2][i % 6]}px"></i>`).join('');
      layer.innerHTML = `<div class="idc-stage"><div class="idc-hold">` +
        `<div class="idc-id"><div class="idc-face">${face}</div><div class="idc-name">${me.name}</div><div class="idc-role">Explorer · ${empId(me.id)}</div><div class="idc-bars">${bars}</div></div>` +
        `<div class="idc-route"><div class="idc-title">MY ROUTE · ${p.done}/${R.STOPS.length}</div>` +
        `<div class="idc-line">${R.STOPS.map((s, i) => slot(s, i, p.done, thump)).join('<i class="idc-dash"></i>')}</div><div class="idc-next">${nextLine(p)}</div></div>` +
        `</div><div class="idc-hint"><kbd>I</kbd> or <kbd>Esc</kbd> to close</div></div>`;
    };

    const setFresh = (on) => { fresh = on; write(STORE.fresh, on ? '1' : '0'); btn.classList.toggle('fresh', on); };
    // while it is open the player is held, like every other card, so a held key cannot walk the hero and nothing else (TOKEN-1's part card)
    // opens on top of it; TOKEN-1's own explanation keeps the dialog's keys, so the intro does not hold
    const show = (thump) => {
      if (!introRunning) { TF.lockPlayer(true); holding = true; }
      open = true; setFresh(false); render(thump);
      layer.hidden = false; requestAnimationFrame(() => layer.classList.add('on'));
    };
    const hide = () => {
      if (holding) { TF.lockPlayer(false); holding = false; }
      open = false; layer.classList.remove('on'); setTimeout(() => { if (!open) layer.hidden = true; }, 260);
    };
    const wiggle = () => { btn.classList.remove('wiggle'); void btn.offsetWidth; btn.classList.add('wiggle'); };

    btn.addEventListener('click', (e) => { e.stopPropagation(); btn.blur(); if (open) hide(); else if (free()) show(); });
    layer.addEventListener('click', (e) => { if (e.target === layer && !introRunning) hide(); });
    addEventListener('keydown', (e) => {
      if (open && introRunning) return;   // TOKEN-1's explanation is on screen: its keys move the dialog on
      if (open) {
        e.stopImmediatePropagation(); e.preventDefault();
        if (!e.repeat && (e.code === 'KeyI' || e.code === 'Escape')) hide();
        return;
      }
      if (e.code === 'KeyI' && !e.repeat && free()) { e.stopImmediatePropagation(); show(); }
    }, true);

    const loadPortrait = () => {
      const id = who().id, c = window.CHARS && window.CHARS[id], src = window.CHAR_SHEETS && window.CHAR_SHEETS[id];
      if (!c || !src || !c.animations.idle_down) return;
      const [ax, ay, aw, ah] = c.rects[c.animations.idle_down.start], s = Math.min(aw, ah * .6), img = new Image();
      img.onload = () => {
        const cv = document.createElement('canvas'); cv.width = cv.height = 232;
        cv.getContext('2d').drawImage(img, ax + (aw - s) / 2, ay, s, s, 0, 0, 232, 232);
        portrait = cv.toDataURL(); if (open) render();
      };
      img.onerror = () => console.warn('ID card: no portrait for', id);
      img.src = src;
    };

    const intro = () => {
      introRunning = true; show();
      TF.talk('TOKEN-1', ['This is your Calfus ID. On the right is your route: every office to visit, in order.', 'Open it any time with the little card button, or press I. It always shows where to go next.']);
      const wait = setInterval(() => {
        if (TF.talking) return;
        clearInterval(wait); introRunning = false; seen = true; write(STORE.seen, '1'); hide(); setTimeout(wiggle, 280);
      }, TICK_MS);
    };
    const ready = () => !TF.token1 || TF.token1.joined();
    setInterval(() => {
      if (open || !free()) { freeSince = 0; return; }
      freeSince = freeSince || performance.now();
      if (performance.now() - freeSince < FREE_FOR_MS) return;
      if (pending !== null) { const i = pending; pending = null; show(i); return; }
      if (!seen && ready()) intro();
    }, TICK_MS);

    TF.on('game', (e) => {
      if (!R.isWin(e)) return;
      const before = R.progress(won).done;
      won = R.addWin(won, e.game); write(STORE.won, JSON.stringify(won));
      if (R.progress(won).done > before) { pending = before; setFresh(true); }
    });
    TF.on('boot', loadPortrait);
    btn.classList.toggle('fresh', fresh);
  };

  window.IdCard = { install };
})();
