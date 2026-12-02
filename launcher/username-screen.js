// The username, asked right after the character pick (launcher/start.js): "What should we call you?". The character you picked waves from a
// round frame on the left; on the right the name field checks as you type and says so at once:
//   empty → a hint;  too short / odd letters → why, straight away (no server);  a short pause → "Checking…";  free → a green tick;
//   taken or reserved → why, and three free names to tap;  the server out of reach → "Couldn't reach" and Retry;
//   Let's go → "Saving…" while it is claimed (a name taken in the meantime drops back to taken), then a welcome, which stays up while the game
//   makes your character and draws its first frames, and fades straight onto the game: no loading screen between (launcher/start.js, main.js).
// Back returns to the character pick, which fades in over this screen. The look is css/username.css (the launcher's sunny storybook style, a framed
// sign after the team's reference); the talking to the back end is launcher/username-service.js. Keys stop at this screen, so nothing behind it moves.
// Browser only: window.UsernameScreen.run({ character }) resolves with { name, leave } (the name saved as tokenfall.name; leave() fades the welcome
// onto the game and resolves when it is gone) or { back: true }.
(function () {
  const KEY = 'tokenfall.name';
  const saved = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const WHY = {
    short: 'At least 3 characters.', long: 'At most 16 characters.', start: 'Start with a letter.',
    chars: 'Only letters, numbers, dots and underscores.', edge: 'No double dots or underscores, and not at the end.',
  };
  const WELCOME_MS = 900;   // the welcome is read before the card fades onto the game
  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function run({ character } = {}) {
    return new Promise((done) => {
      const N = window.TokenFallNames, CS = window.CharSelect;
      const who = (CS && CS.ROSTER.find((r) => r.id === character)) || { id: character, name: character, specialty: '' };
      const el = document.createElement('div');
      el.id = 'uname'; el.tabIndex = -1;
      el.innerHTML = `<div class="un-backdrop"><i class="c1"></i><i class="c2"></i><i class="c3"></i><b class="h1"></b><b class="h2"></b></div>
      <form class="un-card" novalidate role="dialog" aria-labelledby="un-title" data-state="empty">
        <div class="un-ribbon"><span id="un-title">What should we call you?</span></div>
        <div class="un-inner">
          <div class="un-who"><div class="un-face"></div><span class="un-char">${esc(who.name)}</span><span class="un-spec">${esc(who.specialty)}</span></div>
          <div class="un-form">
            <label class="un-label" for="un-input">Your username</label>
            <div class="un-field"><input id="un-input" name="username" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="${N.MAX + 4}" placeholder="e.g. sahil.r" aria-describedby="un-msg">
              <span class="un-ic" aria-hidden="true"></span></div>
            <p class="un-msg" id="un-msg" role="status" aria-live="polite"></p>
            <div class="un-sugg"></div>
            <p class="un-note">Everyone in the lobby sees this name above you.</p>
          </div>
        </div>
        <div class="un-buttons"><button type="button" class="un-btn un-back">&#8249; Back</button><button type="submit" class="un-btn un-go" disabled>Let's go <span class="un-arrow">&#9656;</span></button></div>
        <i class="un-spark s1"></i><i class="un-spark s2"></i><i class="un-spark s3"></i><i class="un-spark s4"></i>
      </form>`;
      const q = (s) => el.querySelector(s), card = q('.un-card'), input = q('#un-input'), msg = q('.un-msg'), sugg = q('.un-sugg'), go = q('.un-go');
      if (window.CharSelectScreen && window.CharSelectScreen.drawHead) window.CharSelectScreen.drawHead(who.id, q('.un-face'));

      let seq = 0, timer = 0, name = '', busy = false, closing = false;
      // one place sets what the screen shows: the state (the field's colour and icon), the line under the field, the free names to tap
      const set = (state, html = '', names = []) => {
        card.dataset.state = state; msg.innerHTML = html;
        sugg.innerHTML = names.map((n) => `<button type="button" class="un-chip" data-n="${esc(n)}">${esc(n)}</button>`).join('');
        go.disabled = state !== 'free';
        go.innerHTML = state === 'claiming' ? '<span class="un-spin"></span> Saving…' : `Let's go <span class="un-arrow">&#9656;</span>`;
      };
      const ask = async () => {   // the server's answer for the name in the field; an answer for an older name is dropped
        const mine = ++seq, n = name;
        set('checking', 'Checking if it\'s free…');
        try {
          const r = await N.check(n, who.id); if (mine !== seq) return;
          if (r.available) set('free', `<b>${esc(n)}</b> is free. It's yours!`);
          else set('taken', r.reason === 'reserved' ? `<b>${esc(n)}</b> is kept for the game. Try one of these:` : `<b>${esc(n)}</b> is taken. Try one of these:`, r.suggestions || []);
        } catch (e) { if (mine === seq) set('error', 'Couldn\'t reach the name server. <button type="button" class="un-retry">Retry</button>'); }
      };
      const changed = () => {
        clearTimeout(timer); seq++;
        const v = N.validate(input.value); name = v.ok ? v.name : '';
        if (v.reason === 'empty') return set('empty', 'Pick a name for the lobby: 3 to 16 letters, numbers, dots or underscores.');
        if (!v.ok) return set('invalid', esc(WHY[v.reason]));
        set('typing', 'Checking if it\'s free…'); timer = setTimeout(ask, 380);   // a short pause after the last key, then ask
      };
      // Back (or Esc) to the pick: answered at once, and this screen stays up, inert, while the pick fades in over it, then goes (launcher/start.js)
      const back = () => {
        if (closing) return; closing = true;
        el.style.pointerEvents = 'none'; el.inert = true;
        done({ back: true });
        if (window.TokenFallMenus) TokenFallMenus.goWhenCovered(el); else setTimeout(() => el.remove(), 700);
      };
      // Into the game: the welcome stays up while the game makes the hero and draws its first frames, then the card fades straight onto it. main.js
      // calls leave() (window.TokenFallHandover); the welcome is up for WELCOME_MS at least, and a game that never calls (a boot that failed) gets it
      // after 20 s anyway, so the card cannot hang there for ever. Opacity and scale only: the compositor runs it however busy those first frames are.
      const handover = () => {
        const shown = performance.now(); let leaving = null;
        const leave = () => leaving || (leaving = new Promise((res) => setTimeout(() => {
          let gone = false; const out = () => { if (gone) return; gone = true; el.remove(); res(); };
          if (!el.animate) return out();
          const o = { duration: 480, easing: 'cubic-bezier(.33, 1, .68, 1)', fill: 'forwards' };
          el.animate([{ opacity: 1 }, { opacity: 0 }], o).onfinish = out;
          if (!still) card.animate([{ transform: 'none' }, { transform: 'scale(1.05)' }], o);
          setTimeout(out, 1200);
        }, Math.max(0, WELCOME_MS - (performance.now() - shown)))));
        setTimeout(leave, 20000);
        return leave;
      };
      const submit = async () => {
        if (busy || closing) return;
        if (card.dataset.state === 'typing') { clearTimeout(timer); await ask(); }   // Enter before the pause ran out: ask now
        if (card.dataset.state !== 'free') return;
        busy = true; input.disabled = true; const mine = ++seq, n = name;
        set('claiming', `Saving <b>${esc(n)}</b>…`);
        try {
          const r = await N.claim(n, who.id); if (mine !== seq) return;
          if (r.ok) {
            try { localStorage.setItem(KEY, r.name); } catch (e) {}
            closing = true; q('.un-back').disabled = true;   // the name is yours: no going back from the welcome
            set('done', `Welcome to TokenFall, <b>${esc(r.name)}</b>!`); go.innerHTML = '&#10003; All set';
            done({ name: r.name, leave: handover() });
          } else set('taken', `Someone just took <b>${esc(n)}</b>. Try one of these:`, r.suggestions || []);
        } catch (e) { set('error', 'Couldn\'t reach the name server. <button type="button" class="un-retry">Retry</button>'); }
        busy = false; if (card.dataset.state !== 'done') { input.disabled = false; input.focus(); }
      };

      input.addEventListener('input', changed);
      card.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
      q('.un-back').addEventListener('click', back);
      card.addEventListener('click', (e) => {
        const chip = e.target.closest('.un-chip'); if (chip) { input.value = chip.dataset.n; changed(); input.focus(); return; }
        if (e.target.closest('.un-retry')) { clearTimeout(timer); ask(); }
      });
      el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); back(); } });
      el.addEventListener('keyup', (e) => e.stopPropagation());

      document.body.appendChild(el);
      input.value = saved(); changed();
      requestAnimationFrame(() => el.classList.add('on'));
      setTimeout(() => input.focus({ preventScroll: true }), 60);
    });
  }
  window.UsernameScreen = { run, KEY, saved };
})();
