// TokenFall: the Settings button at the top right of the open world, and its panel: time of day, music (on/off and loudness), large text, the camera
// view, the graphics (Low / Medium / High), the controls, and (opened with ?admin) the admin switch for the glitch battles. It takes over from daylight.js's own sun button (hidden in css/settings.css); the full time console is one click further.
// Hidden while a minigame is open or the world is loading (css/settings.css). Esc closes it.
// Classic script: shares one global scope with the other js/game files, loaded after ui.js by index.html.
(() => {
  const ui = document.getElementById('ui');
  const MOOD_ICONS = [['Morning', 8, '🌅'], ['Afternoon', 14, '☀️'], ['Evening', 18.5, '🌇'], ['Night', 22.5, '🌙']];
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'st-btn'; btn.setAttribute('aria-haspopup', 'dialog');
  btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/><circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>Settings';
  const wrap = document.createElement('div'); wrap.className = 'st-back'; wrap.hidden = true;
  wrap.innerHTML = '<div class="st-card" role="dialog" aria-label="Settings"><div class="st-head"><h2>Settings</h2><button type="button" class="st-x" data-a="close">Close · Esc</button></div><div class="st-body"></div></div>';
  ui.append(btn, wrap);
  const body = wrap.querySelector('.st-body');
  const bigOn = () => ui.classList.contains('big');
  const hourNow = () => (TF.daylight ? TF.daylight.state.hour : 14);
  // Graphics: Low / Medium / High (setup.js: the render tier, and DETAIL, how much of the world is built). The world is built for one of them, so a
  // change reloads the page; you come back where you stood, facing the same way, in the same camera view (main.js reads tf.resume), menus skipped.
  // Not while the hero is held (a ride, a game, a talk) or on a trip: there is no standing place to come back to then
  const GFX_LEVELS = [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']];
  const gfxNow = () => GFX || ['low', 'medium', 'high'][DETAIL];
  let gfxBusy = false;
  const setGraphics = (v) => {
    if (gfxBusy || v === gfxNow() || TF.locked || TF.traveling) return;
    gfxBusy = true;
    try {
      localStorage.setItem(GFX_KEY, v);
      sessionStorage.setItem('tf.resume', JSON.stringify({ zone: TF.zone, x: TF.hero.x, y: TF.hero.y, dir: TF.hero.dir, cam: camView }));
      sessionStorage.setItem('tf.started', '1');
    } catch (e) { /* not saved: the page still reloads, at the default */ }
    const u = new URL(location.href); u.searchParams.delete('q');   // a forced ?q= would overrule the new setting
    setTimeout(() => location.replace(u.href), 120);   // a beat for "Reloading the world…" to show
  };

  function render() {
    const m = TF.music, h = hourNow();
    const near = MOOD_ICONS.reduce((a, b) => (Math.abs(b[1] - h) < Math.abs(a[1] - h) ? b : a));
    body.innerHTML =
      `<section><h3>Time of day</h3><div class="st-moods">${MOOD_ICONS.map((x) => `<button type="button" class="st-mood${x === near ? ' on' : ''}" data-a="hour" data-v="${x[1]}"><span>${x[2]}</span>${x[0]}</button>`).join('')}</div>` +
      `<button type="button" class="st-link" data-a="console">More time controls…</button></section>` +
      `<section><h3>Music</h3><div class="st-row"><button type="button" class="st-tog${m && !m.muted ? ' on' : ''}" data-a="music" aria-pressed="${!!(m && !m.muted)}"><i></i>${m && !m.muted ? 'On' : 'Off'}</button>` +
      `<input type="range" min="0" max="100" value="${Math.round((m ? m.volume : .32) * 100)}" data-a="vol" aria-label="Music volume"${m && m.muted ? ' disabled' : ''}></div></section>` +
      `<section><h3>Display</h3><div class="st-row"><span>Large text</span><button type="button" class="st-tog${bigOn() ? ' on' : ''}" data-a="big" aria-pressed="${bigOn()}"><i></i>${bigOn() ? 'On' : 'Off'}</button></div>` +
      (TF.guide ? `<div class="st-row"><span>Show the way</span><button type="button" class="st-tog${guideOn() ? ' on' : ''}" data-a="guide" aria-pressed="${guideOn()}"><i></i>${guideOn() ? 'On' : 'Off'}</button></div>` : '') +
      `<div class="st-row"><span>Camera</span><div class="st-seg"><button type="button" class="${camView === 0 ? 'on' : ''}" data-a="cam" data-v="0">Close</button><button type="button" class="${camView === 1 ? 'on' : ''}" data-a="cam" data-v="1">Wide</button></div></div></section>` +
      `<div class="st-row"><span>Graphics</span><div class="st-seg">${GFX_LEVELS.map(([v, t]) => `<button type="button" class="${gfxNow() === v ? 'on' : ''}" data-a="gfx" data-v="${v}"${TF.locked || TF.traveling ? ' disabled' : ''}>${t}</button>`).join('')}</div></div>` +
      `<p class="st-note">${gfxBusy ? 'Reloading the world…' : 'Changing it reloads the world. You stay right where you are.'}</p>` +
      (TF.battles && TF.battles.admin ? `<section><h3>Admin</h3><div class="st-row"><span>Glitch battles</span><button type="button" class="st-tog${TF.battles.on ? ' on' : ''}" data-a="battles" aria-pressed="${TF.battles.on}"><i></i>${TF.battles.on ? 'On' : 'Off'}</button></div></section>` : '') +
      `<section><h3>Controls</h3><div class="st-keys">${[['↑↓←→', 'Move'], ['WASD', 'Move (alt)'], ['Shift', 'Run'], ['Space', 'Jump'], ['E', 'Interact'], ['V', 'View'], ['M', 'Map'], ['I', 'ID card'], ['N', 'Music'], ['G', 'Glitch log'], ['L', 'Large text']].map((k) => `<kbd>${k[0]}</kbd><span>${k[1]}</span>`).join('')}</div></section>`;
  }
  // the time console opened from here gets a Back button at its top left, which returns to this panel
  let back = null;
  const backBtn = () => {
    if (back) return back;
    const h = document.querySelector('.dl-box h3'); back = document.createElement('button'); back.type = 'button'; back.className = 'dl-back'; back.textContent = '‹ Back'; back.hidden = true;
    h.prepend(back);
    back.addEventListener('click', () => { back.hidden = true; TF.daylight.close(); setTimeout(open, 180); });
    h.querySelector('[data-x]').addEventListener('click', () => { back.hidden = true; });
    return back;
  };
  addEventListener('keydown', (e) => { if (back && !back.hidden && (e.code === 'Escape' || e.code === 'KeyE')) back.hidden = true; }, true);
  const guideOn = () => !!TF.guide && TF.guide.state === 'on';
  const open = () => { render(); wrap.hidden = false; btn.setAttribute('aria-expanded', 'true'); };
  const close = () => { wrap.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.blur(); };
  btn.addEventListener('click', () => (wrap.hidden ? open() : close()));
  wrap.addEventListener('click', (e) => {
    if (e.target === wrap) return close();
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'close') return close();
    if (a === 'hour' && TF.daylight) TF.daylight.set({ hour: +b.dataset.v }, 1100);
    if (a === 'console' && TF.daylight) { close(); if (TF.daylight.open()) backBtn().hidden = false; return; }
    if (a === 'music' && TF.music) TF.music.setMuted(!TF.music.muted);
    if (a === 'guide' && TF.guide) TF.guide.set(!guideOn());
    if (a === 'big') { ui.classList.toggle('big'); try { localStorage.setItem('tokenfall.bigtext', bigOn() ? '1' : '0'); } catch (err) { /* not saved */ } }
    if (a === 'cam') setCamView(+b.dataset.v);
    if (a === 'gfx') setGraphics(b.dataset.v);
    if (a === 'battles' && TF.battles && TF.battles.admin) TF.battles.set(!TF.battles.on);
    if (a !== 'vol') render();
  });
  wrap.addEventListener('input', (e) => { if (e.target.dataset.a === 'vol' && TF.music) TF.music.setVolume(e.target.value / 100); });
  // Esc closes it; while it is open the keys do not walk the hero
  addEventListener('keydown', (e) => { if (wrap.hidden) return; if (e.code === 'Escape') close(); if (!/^(INPUT)$/.test((document.activeElement || {}).tagName)) e.stopImmediatePropagation(); }, true);
  // a game opening closes it
  new MutationObserver(() => { if (ui.dataset.play === '1' && !wrap.hidden) close(); }).observe(ui, { attributes: true, attributeFilter: ['data-play'] });
})();
