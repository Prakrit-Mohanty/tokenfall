// Token Tower — progress, mastery and the debrief panel. Browser: window.JengaProgress. Node: require('./jenga-progress.js').
//
// ONE store and ONE export for all the games: this module keeps its data in a namespaced slot ("jenga") of the Glass Bridge's saved data (bridge-progress.js:
// progress.ns / progress.save / progress.addExportSection), so Export JSON gives one file with every game in it under clearly named sections. The saved data stays at
// version 1: a save made before Token Tower existed loads untouched and simply has no "jenga" slot yet (tested, with the carrom slot beside it).
//
//   create({ shared, fixed })   -> adapter    what jenga-play.js uses: newRun() -> { playerId, runIndex, history }, onEvent(e), attach(play, TF)
//   install(TF)                 at the lobby's boot: finds window.bridgePlay.progress, plugs the adapter into window.jengaPlay, adds the export section
//   pure and tested: emptyData, applyEvent, sideStats, sideWeights, revisitList, historyFor, buildExport, isMastered
//
// Data (the "jenga" slot): { v, runCount, concepts: { id: { attempts, firstTryCorrect, wrongTries, timedOut, partial, toppled, variantsSeen, firstTry: [{ v, r }], wrong, mastered } },
//   runs: [{ runIndex, seed, finished, stars, placed, wrongTries, tipped, why, height, points, tokens, timeMs, variants }], sideWeights }
// Events: run, answer ({ credit, correct, firstTry, wrongId?, timedOut?, toppled? }), finish, abandon.
//   attempts = questions answered (right, or timed out); wrongTries = wrong pulls. A wrong pull is not an attempt: the same question carries on.
// Mastery: a first-try correct pull in two DIFFERENT variants on two DIFFERENT runs (the same rule as the other games). An answer from a run left with Esc is kept as a partial
// attempt and never counts towards mastery.
(function (root, factory) {
  const isNode = typeof module === 'object' && module.exports;
  const api = factory(isNode ? require('./jenga-content.js') : root.JENGA_CONTENT, isNode ? require('./carrom-world.js') : root.CarromWorld, isNode ? require('./carrom-progress.js') : root.CarromProgress);
  if (isNode) module.exports = api;
  else root.JengaProgress = api;
})(this, function (C, CW, CP) {
  const NS = 'jenga', MAX_RUNS = 30, SIDE_IDS = ['approach', 'agents', 'proof', 'pilot'];
  const STYLE = CW.STYLE, SIDE_STYLE = { approach: STYLE[0], agents: STYLE[1], proof: STYLE[2], pilot: STYLE[3] };   // amber, green, cyan, rose: the same four as the answer slots
  const CARD = Object.fromEntries(C.CARDS.map((c) => [c.id, c]));
  const sideOfCard = (c) => (c.side === 'case' ? c.counts : c.side);   // the finale cards feed the approach, proof and pilot bars

  // ---------------------------------------------------------------- pure
  const emptyData = () => ({ v: 1, runCount: 0, concepts: {}, runs: [], sideWeights: {} });
  const concept = (d, id) => d.concepts[id] || (d.concepts[id] = { attempts: 0, firstTryCorrect: 0, wrongTries: 0, timedOut: 0, partial: 0, toppled: 0, variantsSeen: [], firstTry: [], wrong: {}, mastered: false });
  function isMastered(c) {   // some two first-try successes differ in both variant and run
    const f = c.firstTry;
    for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) if (f[i].v !== f[j].v && f[i].r !== f[j].r) return true;
    return false;
  }
  const conceptScore = (c) => (!c ? 0 : c.mastered ? 1 : c.firstTry.length ? 0.5 : 0);
  function sideStats(d) {
    return SIDE_IDS.map((id) => {
      const cards = C.CARDS.filter((c) => sideOfCard(c) === id), sum = cards.reduce((n, c) => n + conceptScore(d.concepts[c.id]), 0);
      return { id, name: C.SIDES[id].name, zone: C.SIDES[id].zone, mastery: sum / cards.length, mastered: cards.filter((c) => (d.concepts[c.id] || {}).mastered).length, total: cards.length,
        attempts: cards.reduce((n, c) => n + ((d.concepts[c.id] || {}).attempts || 0), 0) };
    });
  }
  // 0.5 (mastered) .. 2.5 (nothing mastered yet); a side never met gets a neutral 1.5
  const sideWeights = (d) => Object.fromEntries(sideStats(d).map((s) => [s.id, +(s.attempts ? 0.5 + 2 * (1 - s.mastery) : 1.5).toFixed(3)]));
  function revisitList(d, n = 4) {
    return Object.keys(d.concepts).map((id) => Object.assign({ id }, d.concepts[id])).filter((c) => CARD[c.id] && !c.mastered && (c.attempts || c.partial || c.wrongTries))
      .sort((a, b) => (b.wrongTries + b.timedOut) - (a.wrongTries + a.timedOut) || b.attempts - a.attempts || a.id.localeCompare(b.id)).slice(0, n)
      .map((c) => { const miss = c.wrongTries + c.timedOut;
        return { id: c.id, title: CARD[c.id].title, side: sideOfCard(CARD[c.id]), sideName: C.SIDES[sideOfCard(CARD[c.id])].name, idea: CARD[c.id].idea, wrongTries: c.wrongTries, attempts: c.attempts,
          note: miss ? `${miss} miss${miss === 1 ? '' : 'es'}` : 'right first time, not proven yet' }; });
  }
  // what the generator reads: variants of the last runs (anti-repeat), and per concept how often it was missed (a timed-out question counts as a miss) and whether it is mastered
  const historyFor = (d) => ({
    runs: d.runs.map((r) => ({ variants: r.variants || [] })),
    concepts: Object.fromEntries(Object.entries(d.concepts).map(([id, c]) => [id, { attempts: c.attempts, wrongTries: c.wrongTries + c.timedOut, mastered: c.mastered }])),
    sideWeights: d.sideWeights,
  });

  // cur = { runIndex, run } is the run in progress (kept by the caller, not saved)
  function applyEvent(d, e, cur) {
    if (e.type === 'run') {
      cur.runIndex = e.runIndex;
      cur.run = { runIndex: e.runIndex, seed: e.seed, finished: false, stars: 0, placed: 0, wrongTries: 0, tipped: false, why: null, height: 0, points: 0, tokens: 0, timeMs: 0, variants: (e.seen || []).slice() };
      d.runs.push(cur.run); if (d.runs.length > MAX_RUNS) d.runs.splice(0, d.runs.length - MAX_RUNS);
    } else if (e.type === 'answer' && CARD[e.conceptId]) {
      const c = concept(d, e.conceptId);
      if (!c.variantsSeen.includes(e.variantId)) c.variantsSeen.push(e.variantId);
      if (!e.credit) c.partial++;   // left mid-run: kept, but it earns no mastery and adds no miss
      else if (e.timedOut) { c.attempts++; c.timedOut++; }
      else if (e.correct) {
        c.attempts++;
        if (e.toppled) c.toppled++;
        if (e.firstTry) { c.firstTryCorrect++; if (!c.firstTry.some((x) => x.v === e.variantId && x.r === cur.runIndex)) c.firstTry.push({ v: e.variantId, r: cur.runIndex }); if (c.firstTry.length > 24) c.firstTry.shift(); }
      } else { c.wrongTries++; if (e.wrongId) c.wrong[e.wrongId] = (c.wrong[e.wrongId] || 0) + 1; }
      c.mastered = isMastered(c);
      if (cur.run && !cur.run.variants.includes(e.variantId)) cur.run.variants.push(e.variantId);
    } else if (e.type === 'finish' && cur.run) {
      Object.assign(cur.run, { finished: true, stars: e.stars, placed: e.placed, wrongTries: e.wrongTries, tipped: !!e.tipped, why: e.why || null, height: e.height, points: e.points, tokens: e.tokens, timeMs: e.timeMs, variants: e.seen || cur.run.variants });
      cur.run = null;
    } else if (e.type === 'abandon' && cur.run) {
      Object.assign(cur.run, { finished: false, placed: e.placed || 0, wrongTries: e.wrongTries || 0, points: +(e.points || 0).toFixed(2), timeMs: e.timeMs || 0, variants: e.seen || cur.run.variants });
      cur.run = null;
    }
    d.sideWeights = sideWeights(d);
    return d;
  }

  function buildExport(d, now = new Date()) {
    const done = d.runs.filter((r) => r.finished);
    return {
      game: 'Uplink · Token Tower', schema: 1, exportedAt: now.toISOString(),
      summary: { runsStarted: d.runs.length, runsFinished: done.length, bestStars: done.reduce((m, r) => Math.max(m, r.stars), 0), tokensBanked: done.reduce((n, r) => n + r.tokens, 0),
        tallestTower: done.reduce((m, r) => Math.max(m, r.height), 0), towersFallen: done.filter((r) => r.why === 'tipped' || r.why === 'wrongs').length,
        conceptsMastered: Object.values(d.concepts).filter((c) => c.mastered).length, conceptsTotal: C.CARDS.length },
      mastery: 'A concept is mastered after a first-try correct pull in two different variants on two different runs. Building and landing AI at work: choosing an approach, agents and automation, proving it keeps working, picking and landing use cases.',
      sides: sideStats(d).map((s) => ({ id: s.id, name: s.name, mastery: +s.mastery.toFixed(3), conceptsMastered: s.mastered, conceptsTotal: s.total })),
      concepts: C.CARDS.map((c) => { const x = d.concepts[c.id] || {}; return { id: c.id, title: c.title, side: sideOfCard(c), idea: c.idea, attempts: x.attempts || 0, firstTryCorrect: x.firstTryCorrect || 0, wrongTries: x.wrongTries || 0,
        timedOut: x.timedOut || 0, toppled: x.toppled || 0, partialAttempts: x.partial || 0, variantsSeen: x.variantsSeen || [], mastered: !!x.mastered }; }),
      runs: d.runs.map((r) => ({ runIndex: r.runIndex, seed: r.seed, finished: r.finished, stars: r.stars, placed: r.placed, wrongTries: r.wrongTries, tipped: r.tipped, why: r.why, height: r.height, points: r.points, tokens: r.tokens, timeMs: r.timeMs })),
      sideWeights: d.sideWeights,
    };
  }

  // ---------------------------------------------------------------- the module the game uses
  function create(opts = {}) {
    const shared = opts.shared || null, fixed = opts.fixed || null;
    let local = emptyData(); const cur = { runIndex: 0, run: null };
    const data = () => (shared ? shared.ns(NS, emptyData) : local);
    const save = () => { if (shared) shared.save(); };
    let TF = null, play = null, panel = null, panelOpen = false;
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    // ---- the end screen, in two steps so nobody has to read everything at once:
    //   1. WHAT HAPPENED: one big headline, one plain sentence on why, and one thing to remember   [See my results]
    //   2. YOUR RESULTS: the stars, three numbers, the one topic to practise                        [Play again] [Back to lobby]
    // Enter / E moves forward, Esc goes back to the lobby. (J still saves everything as JSON, for the people who need that, without a button for everyone else.)
    let step = 1, last = null;
    // the look: the storybook skin's plum paper card, rose-gold titles in the slab face, cream paper notes with washi tape for what to remember,
    // a little illustrated wooden tower that matches what happened, and stars and numbers that pop in. Selectors start with "html body .panel.tr"
    // so they win over storybook.css (which pins every panel heading to 16px).
    function makePanel() {
      const style = document.createElement('style'), P = 'html body .panel.tr';
      style.textContent = `
        ${P} { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: min(520px, calc(100vw - 32px)); max-height: calc(100vh - 90px); overflow: visible auto; padding: 0 0 22px; display: none; text-align: center; font-size: 18px; line-height: 1.45; pointer-events: auto; font-variant-ligatures: none; }
        ${P}::before { content: ''; position: absolute; top: -10px; left: calc(50% - 34px); width: 68px; height: 20px; border-radius: 2px; transform: rotate(-4deg); background: repeating-linear-gradient(45deg, rgba(244,199,208,.9) 0 6px, rgba(255,236,214,.9) 6px 12px); box-shadow: 0 1px 2px rgba(40,20,40,.3); z-index: 2; }
        ${P} .hero { position: relative; margin: 0 0 6px; padding: 22px 20px 4px; border-radius: 14px 14px 0 0; background: radial-gradient(120% 90% at 50% 0%, var(--hc, rgba(255,140,120,.28)), transparent 70%); }
        ${P} .hero svg { display: block; margin: 0 auto; width: 150px; height: 120px; overflow: visible; }
        ${P} .ttl { font-family: var(--sb-title) !important; font-size: 40px !important; line-height: 1.05 !important; letter-spacing: .01em; color: var(--tc, #ffd9c2); margin: 6px 0 4px; text-shadow: 0 3px 0 rgba(40,18,36,.55); }
        ${P} .why { margin: 6px auto 14px; max-width: 400px; font-size: 18px; color: #f6e6d2; padding: 0 22px; }
        ${P} .pips { display: flex; gap: 10px; justify-content: center; margin: 4px 0 6px; }
        ${P} .pip { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; font-weight: 800; font-size: 18px; color: #fff; background: #d9534f; box-shadow: 0 3px 0 #8e2d2b, inset 0 2px 0 rgba(255,255,255,.3); animation: tr-pop .4s cubic-bezier(.3,1.6,.5,1) both; }
        ${P} .pip:nth-child(2) { animation-delay: .12s } ${P} .pip:nth-child(3) { animation-delay: .24s }
        ${P} .note { position: relative; margin: 6px 26px 18px; padding: 16px 18px 14px; text-align: left; background: var(--paper); color: var(--paper-ink); border-radius: 6px; transform: rotate(-1.2deg); box-shadow: 0 6px 14px rgba(30,12,28,.35), 0 1px 0 rgba(0,0,0,.08); }
        ${P} .note::after { content: ''; position: absolute; top: -8px; right: 26px; width: 52px; height: 16px; transform: rotate(6deg); background: repeating-linear-gradient(45deg, rgba(190,220,205,.9) 0 6px, rgba(255,246,230,.9) 6px 12px); box-shadow: 0 1px 2px rgba(40,20,40,.25); }
        ${P} .note .nl { font-family: var(--sb-title) !important; font-size: 13px !important; letter-spacing: .14em; text-transform: uppercase; color: #b06a7a; margin-bottom: 2px; }
        ${P} .note .nt { font-family: var(--sb-title) !important; font-size: 21px !important; line-height: 1.2; color: #4a3040; margin-bottom: 4px; }
        ${P} .note .nb { font-size: 17px; line-height: 1.45; color: #5a4050; }
        ${P} .note.sm { padding: 12px 16px; transform: rotate(.8deg); margin-bottom: 16px; } ${P} .note.sm .nt { font-size: 19px !important; margin: 0; }
        ${P} .stars { display: flex; justify-content: center; gap: 8px; margin: 6px 0 2px; }
        ${P} .stars svg { width: 62px; height: 62px; animation: tr-pop .5s cubic-bezier(.3,1.7,.5,1) both; } ${P} .stars svg:nth-child(2) { animation-delay: .15s; transform: translateY(-8px); } ${P} .stars svg:nth-child(3) { animation-delay: .3s; }
        ${P} .sub { font-size: 16px; color: #e9d6c4; opacity: .9; margin: 4px 0 16px; }
        ${P} .tiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 0 22px 16px; }
        ${P} .tile { background: var(--paper); color: var(--paper-ink); border-radius: 14px; padding: 12px 6px 10px; box-shadow: 0 4px 0 rgba(60,30,50,.35); animation: tr-up .45s ease-out both; }
        ${P} .tile:nth-child(2) { animation-delay: .1s } ${P} .tile:nth-child(3) { animation-delay: .2s }
        ${P} .tile svg { width: 30px; height: 30px; display: block; margin: 0 auto 2px; }
        ${P} .tile .n { font-family: var(--sb-title) !important; font-size: 30px !important; line-height: 1.1; color: #4a3040; } ${P} .tile .l { font-size: 14px; color: #7a5a68; }
        ${P} .acts { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; padding: 0 22px; }
        ${P} button { font-family: var(--sb-title) !important; font-size: 19px !important; padding: 10px 26px !important; border-radius: 999px; transition: transform .1s, filter .1s; }
        ${P} button.go { background: linear-gradient(#ffe0a6, #f4b860) !important; color: #4a2410 !important; border: 2px solid #fff1d2 !important; box-shadow: 0 4px 0 #a8642c, 0 8px 16px rgba(40,18,36,.35) !important; }
        ${P} button.ghost { background: transparent !important; color: var(--ink) !important; border: 2px solid rgba(251,240,220,.5) !important; box-shadow: none !important; }
        ${P} button:hover { transform: translateY(-2px); filter: brightness(1.05); } ${P} button:active { transform: translateY(1px); }
        ${P} button kbd { font-size: 12px !important; margin-left: 8px; vertical-align: 2px; }
        ${P} .steps { display: flex; gap: 6px; justify-content: center; margin-top: 14px; } ${P} .steps i { width: 22px; height: 6px; border-radius: 3px; background: rgba(251,240,220,.25); } ${P} .steps i.on { background: var(--gold); }
        ${P} .twr { transform-origin: 75px 112px; } ${P} .fall .twr { animation: tr-tip 1.1s cubic-bezier(.5,0,.7,1) .2s both; } ${P} .fall .blk { animation: tr-drop .9s cubic-bezier(.5,0,.8,1) both; }
        ${P} .stand .spark { animation: tr-tw 1.6s ease-in-out infinite; } ${P} .stand .spark:nth-of-type(2) { animation-delay: .5s } ${P} .stand .spark:nth-of-type(3) { animation-delay: 1s }
        @keyframes tr-pop { from { transform: scale(0); opacity: 0 } to { opacity: 1 } }
        @keyframes tr-up { from { transform: translateY(12px); opacity: 0 } to { transform: none; opacity: 1 } }
        @keyframes tr-tip { from { transform: rotate(0) } to { transform: rotate(14deg) } }
        @keyframes tr-drop { from { transform: translate(0, -40px) rotate(0); opacity: 0 } 30% { opacity: 1 } to { transform: none; opacity: 1 } }
        @keyframes tr-tw { 0%, 100% { opacity: .2; transform: scale(.6) } 50% { opacity: 1; transform: scale(1) } }
        @media (prefers-reduced-motion: reduce) { ${P} *, ${P} *::before { animation: none !important; } }
        @media (max-width: 480px) { ${P} .ttl { font-size: 32px !important; } ${P} .tiles { gap: 6px; margin: 0 14px 14px; } }`;
      document.head.appendChild(style);
      const el = document.createElement('div'); el.className = 'panel tr'; document.getElementById('ui').appendChild(el);
      el.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) act(b.dataset.act); });
      return el;
    }
    // ---- little drawings in the tower's own wood ----
    const WOOD = ['#d9a066', '#c88a52', '#e2b077', '#b97c47'];
    const blockR = (x, y, w, h, k, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${WOOD[k % 4]}" stroke="#7a4a26" stroke-width="2" ${extra}/>`;
    function towerArt(kind) {
      const ground = '<ellipse cx="75" cy="114" rx="62" ry="6" fill="rgba(20,8,20,.35)"/>';
      let rows = ''; for (let i = 0; i < 6; i++) rows += blockR(44, 100 - i * 14, 62, 13, i);
      if (kind === 'fall') {
        const bits = [[8, 98, 40, 12, -18, 0], [104, 100, 38, 12, 22, .15], [20, 84, 34, 11, 35, .3], [112, 82, 30, 11, -30, .45]].map(([x, y, w, h, r, d], i) =>
          `<g class="blk" style="animation-delay:${d}s">${blockR(x, y, w, h, i + 1, `transform="rotate(${r} ${x + w / 2} ${y + h / 2})"`)}</g>`).join('');
        rows = ''; for (let i = 0; i < 4; i++) rows += blockR(44, 100 - i * 14, 62, 13, i);
        return `<svg viewBox="0 0 150 120" class="fall" aria-hidden="true">${ground}<g class="twr">${rows}</g>${bits}</svg>`;
      }
      const spark = (x, y, s) => `<path class="spark" style="transform-origin:${x}px ${y}px" d="M${x} ${y - s}L${x + s * .3} ${y - s * .3}L${x + s} ${y}L${x + s * .3} ${y + s * .3}L${x} ${y + s}L${x - s * .3} ${y + s * .3}L${x - s} ${y}L${x - s * .3} ${y - s * .3}Z" fill="#ffe39a"/>`;
      const clock = kind === 'time' ? '<g transform="translate(118 22)"><circle r="16" fill="#fbf0dc" stroke="#7a4a26" stroke-width="3"/><path d="M0 -9V0L7 4" stroke="#4a3040" stroke-width="3" fill="none" stroke-linecap="round"/></g>' : '';
      return `<svg viewBox="0 0 150 120" class="stand" aria-hidden="true">${ground}${rows}${spark(28, 30, 9)}${spark(124, 56, 7)}${spark(36, 70, 6)}${clock}</svg>`;
    }
    const star = (on) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.3l-5.8 3.1 1.2-6.5L2.6 9.4l6.5-.8z" fill="${on ? '#ffd86a' : 'rgba(251,240,220,.08)'}" stroke="${on ? '#b97a1e' : 'rgba(251,240,220,.35)'}" stroke-width="1.4" stroke-linejoin="round" ${on ? '' : 'stroke-dasharray="2 2"'}/></svg>`;
    const ICON = {
      block: `<svg viewBox="0 0 30 30">${blockR(3, 9, 24, 12, 0)}</svg>`,
      miss: '<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="11" fill="#e5605a" stroke="#8e2d2b" stroke-width="2"/><path d="M10.5 10.5l9 9M19.5 10.5l-9 9" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
      coin: '<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="11" fill="#ffd86a" stroke="#b97a1e" stroke-width="2"/><circle cx="15" cy="15" r="6.5" fill="none" stroke="#b97a1e" stroke-width="1.6"/></svg>',
    };
    function lesson(sum) {   // the one idea worth taking away: the concept behind this run's last wrong pull, if there was one
      const miss = sum.answers.slice().reverse().find((a) => !a.correct && CARD[a.conceptId]);
      return miss ? { title: CARD[miss.conceptId].title, idea: CARD[miss.conceptId].idea } : null;
    }
    function countUp() {   // the numbers on the result tiles tick up from 0
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      panel.querySelectorAll('[data-to]').forEach((el) => {
        const to = +el.dataset.to, pre = el.dataset.pre || '', post = el.dataset.post || '', t0 = performance.now();
        const step = (t) => { const k = Math.min(1, (t - t0) / 700), v = Math.round(to * (1 - Math.pow(1 - k, 3))); el.textContent = pre + v + post; if (k < 1 && panelOpen) requestAnimationFrame(step); };
        el.textContent = pre + '0' + post; requestAnimationFrame(step);
      });
    }
    function render(sum) {
      const won = !sum.collapsed, L = lesson(sum), steps = (n) => `<div class="steps"><i class="${n === 1 ? 'on' : ''}"></i><i class="${n === 2 ? 'on' : ''}"></i></div>`;
      if (step === 1) {
        const k = sum.why === 'done' ? 'win' : sum.why === 'timeout' ? 'time' : 'fall';
        const head = k === 'win' ? 'Your tower stands!' : k === 'time' ? 'Time’s up!' : 'Your tower fell!';
        const glow = k === 'win' ? 'rgba(140,230,160,.3)' : k === 'time' ? 'rgba(255,190,90,.3)' : 'rgba(255,120,110,.32)';
        const tc = k === 'win' ? '#c9ffd8' : k === 'time' ? '#ffe0a6' : '#ffd0c4';
        const why = sum.why === 'tipped' ? 'You set a block down too far to one side, and the tower lost its balance.'
          : sum.why === 'wrongs' ? 'Three wrong pulls. Each one shook the tower, and the third brought it down.'
          : sum.why === 'timeout' ? `The clock ran out with ${sum.placed} of ${sum.total} blocks placed, but your tower is still standing.`
          : `All ${sum.total} questions answered, and not a wobble.`;
        const learn = sum.why === 'tipped' ? { label: 'Tip for next time', title: 'Aim for the middle', idea: 'Set each block where the balance gauge stays green.' }
          : L ? { label: 'Remember', title: L.title, idea: L.idea } : null;
        panel.innerHTML = `<div class="hero" style="--hc:${glow}">${towerArt(k === 'fall' ? 'fall' : k)}<div class="ttl" style="--tc:${tc}">${esc(head)}</div></div>`
          + (sum.why === 'wrongs' ? `<div class="pips" role="img" aria-label="three wrong pulls">${'<span class="pip">✕</span>'.repeat(3)}</div>` : '')
          + `<div class="why">${esc(why)}</div>`
          + (learn ? `<div class="note"><div class="nl">${esc(learn.label)}</div><div class="nt">${esc(learn.title)}</div><div class="nb">${esc(learn.idea)}</div></div>` : '')
          + `<div class="acts"><button class="go" data-act="next" type="button">See my results<kbd>Enter</kbd></button></div>${steps(1)}`;
      } else {
        const min = Math.floor(sum.seconds / 60), sec = String(sum.seconds % 60).padStart(2, '0'), rev = revisitList(data(), 1)[0];
        const cheer = sum.stars === 3 ? 'Flawless building!' : sum.stars === 2 ? 'Solid tower!' : won ? 'It stands. That counts.' : 'Good try. Every tower teaches something.';
        panel.innerHTML = `<div class="hero" style="--hc:rgba(255,216,106,.25)"><div class="stars">${[0, 1, 2].map((i) => star(i < sum.stars)).join('')}</div><div class="ttl" style="--tc:#ffe39a">Your results</div></div>`
          + `<div class="sub">${esc(cheer)} · ⏱ ${min}:${sec}</div>`
          + `<div class="tiles"><div class="tile">${ICON.block}<div class="n" data-to="${sum.placed}" data-post="/${sum.total}">${sum.placed}/${sum.total}</div><div class="l">blocks placed</div></div>`
          + `<div class="tile">${ICON.miss}<div class="n" data-to="${sum.wrongTries}">${sum.wrongTries}</div><div class="l">wrong ${sum.wrongTries === 1 ? 'pull' : 'pulls'}</div></div>`
          + `<div class="tile">${ICON.coin}<div class="n" data-to="${sum.tokens}" data-pre="+">+${sum.tokens}</div><div class="l">tokens earned</div></div></div>`
          + (rev ? `<div class="note sm"><div class="nl">Practise next</div><div class="nt">${esc(rev.title)}</div></div>` : '')
          + `<div class="acts"><button class="go" data-act="again" type="button">Play again<kbd>Enter</kbd></button><button class="ghost" data-act="leave" type="button">Back to lobby<kbd>Esc</kbd></button></div>${steps(2)}`;
        countUp();
      }
    }
    function act(a) {
      if (a === 'next') { step = 2; render(last); panel.scrollTop = 0; return; }
      hide();
      if (!play) return;
      if (a === 'again' && play.playAgain) play.playAgain(); else if (a === 'leave' && play.leaveGame) play.leaveGame(); else play.closeDebrief();
    }
    function open(sum) { if (!panel) panel = makePanel(); last = sum; step = 1; render(sum); panel.style.display = 'block'; panel.scrollTop = 0; panelOpen = true; }
    function hide() { if (panel) panel.style.display = 'none'; panelOpen = false; }
    function close() { act(step === 1 ? 'next' : 'again'); }
    function exportAll() {   // the shared export: the bridge's fields plus a section per other game, in one file
      if (shared && shared.download) { shared.download(); if (TF) TF.sys('Progress exported as JSON (all games).'); return; }
      const blob = new Blob([JSON.stringify(buildExport(data()), null, 2)], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'tokenfall-token-tower-progress.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }

    const adapter = {
      get data() { return data(); }, get panelOpen() { return panelOpen; },
      newRun() { const d = data(), r = { playerId: shared ? shared.data.playerId : (fixed && fixed.playerId) || 'p-local', runIndex: d.runCount++, history: historyFor(d) }; save(); return r; },
      onEvent(e) { applyEvent(data(), e, cur); save(); },
      exportJSON: () => (shared ? shared.exportJSON() : buildExport(data())), exportSection: () => buildExport(data()),
      show: open, hide,
      attach(p, tf) {
        play = p; TF = tf;
        if (shared && shared.addExportSection) shared.addExportSection(NS, (all) => buildExport(all[NS] || emptyData()));
        play.modal = { open: () => panelOpen, close, hide, key: (e) => { if (e.repeat) return false; if (e.code === 'KeyJ') { exportAll(); return true; } if (e.code === 'Escape') { act('leave'); return true; } if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') { close(); return true; } return false; } };
        play.debrief = (sum) => {
          open(sum);
          // the panel says it all; no dialogue box on top of it
        };
      },
    };
    return adapter;
  }

  function install(TF) {
    TF.on('boot', () => {
      const bridge = typeof window !== 'undefined' ? window.bridgePlay : null, play = typeof window !== 'undefined' ? window.jengaPlay : null;
      if (!play) return;
      const adapter = create({ shared: bridge && bridge.progress });
      play.useProgress(adapter); adapter.attach(play, TF);
      if (typeof window !== 'undefined') window.jengaProgress = adapter;
    });
  }
  return { NS, emptyData, applyEvent, sideStats, sideWeights, revisitList, historyFor, buildExport, isMastered, create, install };
});
