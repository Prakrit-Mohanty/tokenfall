// TokenFall: leaving the Calfus Bengaluru office. Its exit pad (office-blr.js) asks where you are heading instead of putting you straight on
// the train: two tickets side by side. A boarding pass to Pune Airport (you land at Gate 12 on the 1st floor, and Gate 7 downstairs flies on to
// the US office, the short way there) and a ticket for the Bengaluru Express back to the TokenFall lobby. Click one, or ← → and Enter, or 1 / 2;
// Esc (or "Stay") keeps you in Bengaluru, and E on the pad asks again.
// Classic script: shares one global scope with the other js/game/ files; travel (loop.js) and AREAS are used only once a ticket is picked.
const BlrLeave = (() => {
  let back = null, cards = [], sel = 0, portal = null, openedAt = 0;
  const css = `
html body #ui .bl-back{position:absolute;inset:0;z-index:31;display:grid;place-items:center;pointer-events:auto;background:rgba(40,26,44,.5);backdrop-filter:blur(4px)}
html body #ui .bl-back[hidden]{display:none}
html body #ui .bl-panel{box-sizing:border-box;width:min(860px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;padding:22px 26px 18px;border-radius:30px;background:#fff8ec;box-shadow:0 10px 0 #e2c9a4,0 30px 60px rgba(0,0,0,.4);animation:blin .3s cubic-bezier(.2,1.3,.4,1)}
@keyframes blin{from{transform:scale(.9) translateY(10px);opacity:0}}
html body #ui .bl-kick{font:700 12px Fredoka,"Baloo 2",sans-serif!important;letter-spacing:.18em;color:#9a6ad8;text-transform:uppercase}
html body #ui .bl-title{margin:2px 0 2px;font:700 34px Fredoka,"Baloo 2",sans-serif!important;color:#3b2a14}
html body #ui .bl-sub{margin:0 0 18px;font:500 15px Poppins,Nunito,sans-serif!important;color:#8a7a5a}
html body #ui .bl-row{display:grid;grid-template-columns:1fr 1fr;gap:20px}
@media (max-width:640px){html body #ui .bl-row{grid-template-columns:1fr}html body #ui .bl-title{font-size:26px!important}}
html body #ui .bl-t{--ac:#e8822a;--sh:#f2c89a;--soft:#fff0dc;--deep:#a8561a;position:relative;display:block;width:100%;border:0;padding:0;text-align:left;cursor:pointer;border-radius:22px;background:#fff;
  box-shadow:0 6px 0 var(--sh),0 14px 26px rgba(60,40,20,.16);transition:transform .16s ease,box-shadow .16s ease;outline:none}
html body #ui .bl-t.train{--ac:#d8404e;--sh:#f2b0b6;--soft:#ffe4e6;--deep:#a02a36}
html body #ui .bl-t:hover,html body #ui .bl-t.on{transform:translateY(-5px);box-shadow:0 11px 0 var(--sh),0 0 0 4px var(--ac),0 22px 36px rgba(60,40,20,.22)}
html body #ui .bl-t:active{transform:translateY(-1px)}
html body #ui .bl-art{display:block;overflow:hidden;border-radius:22px 22px 0 0;aspect-ratio:320/150}
html body #ui .bl-art svg{display:block;width:100%;height:100%}
html body #ui .bl-perf{position:relative;display:block;height:0;margin:0 20px;border-top:3px dashed #eadcc4}
html body #ui .bl-perf::before,html body #ui .bl-perf::after{content:"";position:absolute;top:-13px;width:24px;height:24px;border-radius:50%;background:#fff8ec}
html body #ui .bl-perf::before{left:-33px}html body #ui .bl-perf::after{right:-33px}
html body #ui .bl-body{display:grid;gap:3px;padding:14px 20px 18px}
html body #ui .bl-tag{font:700 12px Fredoka,"Baloo 2",sans-serif!important;letter-spacing:.14em;color:var(--ac);text-transform:uppercase}
html body #ui .bl-name{font:700 27px Fredoka,"Baloo 2",sans-serif!important;color:#2f2620;line-height:1.1}
html body #ui .bl-line{font:500 14px Poppins,Nunito,sans-serif!important;color:#6b5b45}
html body #ui .bl-chip{justify-self:start;margin-top:8px;padding:5px 12px;border-radius:999px;background:var(--soft);color:var(--deep);font:600 13px Fredoka,"Baloo 2",sans-serif!important}
html body #ui .bl-key{position:absolute;top:12px;right:12px;display:grid;place-items:center;width:30px;height:30px;border-radius:10px;background:#fff;color:#6b5b45;font:700 15px Fredoka,sans-serif!important;box-shadow:0 3px 0 #e2c9a4}
html body #ui .bl-foot{display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;margin-top:18px;font:600 13px Fredoka,"Baloo 2",sans-serif!important;color:#8a7a5a}
html body #ui .bl-foot kbd{padding:1px 7px;border-radius:6px;background:#fff;box-shadow:0 2px 0 #e2c9a4;font:inherit}
html body #ui .bl-stay{border:0;padding:8px 16px;border-radius:999px;background:#fff0d8;color:#6b5b45;font:600 14px Fredoka,"Baloo 2",sans-serif!important;cursor:pointer;box-shadow:0 3px 0 #e2c9a4}
html body #ui .bl-trail{stroke-dasharray:7 9;animation:bltrail 1.4s linear infinite}
@keyframes bltrail{to{stroke-dashoffset:-32}}
html body #ui .bl-plane{animation:blbob 3.2s ease-in-out infinite}
@keyframes blbob{50%{transform:translate(4px,-5px)}}
html body #ui .bl-steam circle{transform-box:fill-box;transform-origin:center;animation:blpuff 2.4s ease-out infinite}
html body #ui .bl-steam circle:nth-child(2){animation-delay:.8s}html body #ui .bl-steam circle:nth-child(3){animation-delay:1.6s}
@keyframes blpuff{0%{opacity:0;transform:translate(0,8px) scale(.5)}30%{opacity:.95}100%{opacity:0;transform:translate(-14px,-16px) scale(1.25)}}
@media (prefers-reduced-motion:reduce){html body #ui .bl-trail,html body #ui .bl-plane,html body #ui .bl-steam circle,html body #ui .bl-panel{animation:none}}`;
  // the boarding pass: dusk over Bengaluru, the skyline with Vidhana Soudha's dome, a jet climbing away with its contrail
  const fly = `<svg viewBox="0 0 320 150" aria-hidden="true"><defs><linearGradient id="blSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a7c"/><stop offset=".55" stop-color="#ffc58e"/><stop offset="1" stop-color="#ffe8c2"/></linearGradient></defs>
    <rect width="320" height="150" fill="url(#blSky)"/><circle cx="74" cy="100" r="28" fill="#fff3cf" opacity=".85"/>
    <g fill="#fff" opacity=".8"><ellipse cx="252" cy="34" rx="30" ry="8"/><ellipse cx="272" cy="28" rx="17" ry="8"/><ellipse cx="54" cy="36" rx="22" ry="6"/></g>
    <path d="M0 150V120h18v-12h14v12h12V98h16v22h10v-9h12v9h12v-16h4v-8h8v8h4v16h10v-14q16-24 32 0v14h10v-30h18v30h12v-12h16v12h14v-34h20v34h12v-18h18v18h20v-10h16v10h8V150z" fill="#8a5a86"/>
    <path d="M144 106h32M150 112v8m10-8v8m10-8v8" stroke="#6e4470" stroke-width="2"/><circle cx="160" cy="88" r="3" fill="#ffd36b"/>
    <g fill="#ffe08a" opacity=".85"><rect x="62" y="104" width="3" height="3"/><rect x="68" y="110" width="3" height="3"/><rect x="226" y="98" width="3" height="3"/><rect x="232" y="106" width="3" height="3"/><rect x="274" y="112" width="3" height="3"/></g>
    <rect y="140" width="320" height="10" fill="#5a3a5e"/><path d="M0 145h320" stroke="#ffe08a" stroke-width="2" stroke-dasharray="6 10"/>
    <path class="bl-trail" d="M34 134Q140 126 206 70" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <g class="bl-plane"><g transform="translate(224 58) rotate(-26)">
      <path d="M-36 -5h58q13 0 17 5q-4 5-17 5h-58q-6 0-6-5t6-5z" fill="#fff" stroke="#3b4a5a" stroke-width="2"/>
      <path d="M-34 -5l-9-15h9l13 15z" fill="#f0a030" stroke="#3b4a5a" stroke-width="2" stroke-linejoin="round"/>
      <path d="M-4 2l-15 15h10l21-15z" fill="#eef1f4" stroke="#3b4a5a" stroke-width="2" stroke-linejoin="round"/>
      <path d="M-30 2h52" stroke="#f0a030" stroke-width="2"/><g fill="#3b4a5a"><circle cx="-20" cy="-1" r="1.7"/><circle cx="-12" cy="-1" r="1.7"/><circle cx="-4" cy="-1" r="1.7"/><circle cx="4" cy="-1" r="1.7"/><circle cx="12" cy="-1" r="1.7"/></g></g></g>
    <g><rect x="12" y="12" width="96" height="24" rx="12" fill="#fff" opacity=".92"/><text x="60" y="28.5" text-anchor="middle" font-family="Fredoka,sans-serif" font-size="13" font-weight="700" fill="#c0601a">BLR → PNQ</text></g></svg>`;
  // the train ticket: the Bengaluru Express on a green hillside under a blue sky, steam rolling off the locomotive
  let coaches = '';
  for (let i = 0; i < 3; i++) { const x = 16 + i * 72;
    coaches += `<rect x="${x}" y="94" width="68" height="32" rx="4" fill="#8f2f2c"/><rect x="${x - 2}" y="89" width="72" height="7" rx="3.5" fill="#4a2a2e"/>` +
      [0, 1, 2, 3, 4].map((k) => `<rect x="${x + 5 + k * 12.5}" y="100" width="9" height="9" rx="1.5" fill="#ffe2b0"/>`).join('') +
      `<rect x="${x}" y="116" width="68" height="3" fill="#d9a63a"/><circle cx="${x + 14}" cy="128" r="5" fill="#2b2b33"/><circle cx="${x + 54}" cy="128" r="5" fill="#2b2b33"/>`; }
  const train = `<svg viewBox="0 0 320 150" aria-hidden="true"><rect width="320" height="150" fill="#cdeefa"/><circle cx="56" cy="32" r="15" fill="#ffd36b"/>
    <g fill="#fff" opacity=".9"><ellipse cx="150" cy="30" rx="26" ry="8"/><ellipse cx="168" cy="24" rx="15" ry="8"/></g>
    <path d="M0 92Q80 62 160 84T320 74V150H0z" fill="#a6d672"/><path d="M0 116Q130 100 320 110V150H0z" fill="#7cc04a"/>
    <g><rect x="196" y="58" width="4" height="16" fill="#7a5a3a"/><circle cx="198" cy="54" r="10" fill="#5aa64a"/><rect x="34" y="66" width="4" height="14" fill="#7a5a3a"/><circle cx="36" cy="62" r="9" fill="#5aa64a"/></g>
    <rect y="132" width="320" height="4" fill="#8a7a6a"/><path d="M0 139h320" stroke="#6a5a4a" stroke-width="3" stroke-dasharray="4 8"/>${coaches}
    <g><rect x="232" y="98" width="60" height="28" rx="5" fill="#2b2b33"/><rect x="232" y="84" width="22" height="42" rx="3" fill="#3a3a44"/><rect x="236" y="89" width="14" height="11" rx="2" fill="#ffe2b0"/>
      <rect x="276" y="76" width="9" height="22" fill="#2b2b33"/><rect x="273" y="74" width="15" height="5" rx="2" fill="#4a4a54"/><path d="M292 112l12 14h-12z" fill="#d8404e"/>
      <circle cx="248" cy="128" r="7" fill="#d8404e" stroke="#2b2b33" stroke-width="3"/><circle cx="272" cy="128" r="7" fill="#d8404e" stroke="#2b2b33" stroke-width="3"/><rect x="232" y="108" width="60" height="3" fill="#d9a63a"/></g>
    <g class="bl-steam" fill="#fff"><circle cx="280" cy="64" r="7"/><circle cx="286" cy="50" r="9"/><circle cx="296" cy="36" r="11"/></g>
    <g><rect x="12" y="12" width="132" height="24" rx="12" fill="#fff" opacity=".92"/><text x="78" y="28.5" text-anchor="middle" font-family="Fredoka,sans-serif" font-size="13" font-weight="700" fill="#a02a36">BLR → TokenFall</text></g></svg>`;
  const TICKETS = [
    { cls: 'fly', art: fly, tag: '✈ By air · flight TF 313', name: 'Pune Airport', line: 'Land at Gate 12, in the Sky Lounge', chip: 'Gate 7 flies on to the US office' },
    { cls: 'train', art: train, tag: '🚆 By train · Bengaluru Express', name: 'TokenFall Lobby', line: 'Arrive at the station by the river', chip: 'The Pune portal and the airport are a short walk' },
  ];
  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    back = document.createElement('div'); back.className = 'bl-back'; back.hidden = true;
    back.innerHTML = `<div class="bl-panel" role="dialog" aria-modal="true" aria-labelledby="bl-title"><div class="bl-kick">Leaving Calfus Bengaluru</div>
      <h2 class="bl-title" id="bl-title">Where to next?</h2><p class="bl-sub">Two ways out of Bengaluru. Take the one that gets you where you're going.</p>
      <div class="bl-row">${TICKETS.map((t, i) => `<button type="button" class="bl-t ${t.cls}" data-i="${i}" aria-label="${t.name}: ${t.line}"><span class="bl-art">${t.art}</span><span class="bl-perf"></span>
        <span class="bl-body"><span class="bl-tag">${t.tag}</span><span class="bl-name">${t.name}</span><span class="bl-line">${t.line}</span><span class="bl-chip">${t.chip}</span></span><span class="bl-key">${i + 1}</span></button>`).join('')}</div>
      <div class="bl-foot"><span><kbd>←</kbd> <kbd>→</kbd> choose · <kbd>Enter</kbd> go</span><button type="button" class="bl-stay">Stay in Bengaluru <kbd>Esc</kbd></button></div></div>`;
    (document.getElementById('ui') || document.body).appendChild(back);
    cards = [...back.querySelectorAll('.bl-t')];
    cards.forEach((c, i) => { c.addEventListener('click', () => go(i)); c.addEventListener('mouseenter', () => pick(i)); });
    back.querySelector('.bl-stay').addEventListener('click', close);
    back.addEventListener('click', (e) => { if (e.target === back) close(); });
    // while it is open the keys are its own (nothing walks or opens behind it)
    addEventListener('keydown', (e) => {
      if (!back || back.hidden) return;
      e.stopImmediatePropagation(); e.preventDefault();
      if (e.repeat || performance.now() - openedAt < 250) return;
      const k = e.code;
      if (k === 'ArrowLeft' || k === 'KeyA') pick(0); else if (k === 'ArrowRight' || k === 'KeyD') pick(1);
      else if (k === 'Digit1' || k === 'Numpad1') go(0); else if (k === 'Digit2' || k === 'Numpad2') go(1);
      else if (k === 'Enter' || k === 'Space' || k === 'KeyE') go(sel); else if (k === 'Escape') close();
    }, true);
  }
  function pick(i) { sel = i; cards.forEach((c, k) => c.classList.toggle('on', k === i)); }
  function open(p) {
    if (!back) build();
    if (!back.hidden || (typeof traveling !== 'undefined' && traveling)) return;
    portal = p; openedAt = performance.now(); back.hidden = false; pick(0); TF.lockPlayer(true);
    cards[0].focus({ preventScroll: true });
  }
  function close() { if (!back || back.hidden) return; back.hidden = true; TF.lockPlayer(false); }
  function go(i) {
    if (!back || back.hidden) return;
    close();
    if (i === 0) { const up = AREAS.airport1; travel({ to: 'airport1', zone: 'blr', kind: 'flight', at: [up.cx + 9.4, up.cz - 3.6], dir: 'down' }); }   // lands at Gate 12, the 1st floor
    else travel(portal || { to: 'lobby', zone: 'blr', kind: 'train' });   // the train home, as the pad always took you
  }
  return { open, close, get isOpen() { return !!back && !back.hidden; } };
})();
