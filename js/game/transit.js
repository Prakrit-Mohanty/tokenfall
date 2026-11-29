// TokenFall: the travel transitions. Every trip hides its loading (the destination's sprite sheets going up to the GPU, its model files, its shader
// programs compiling on the first frames) under a cover that is part of the trip, not a black screen:
//   iris   (glowing portals, minigame doors): the world closes in on the hero in the portal's colour, and opens out from them on arrival
//   doors  (the lift, the fire stairs, the kitchen's staff door): two steel doors slide shut from the sides and part again
//   rush   (the train, a flight): a dark panel sweeps in with speed streaks and carries on out the other side
// While covered, a card names where you are going and its dots keep pulsing. The doors, the rush, the card and the dots are transform/opacity
// animations on anime.js's WAAPI animator, so the browser's compositor runs them even while the main thread is stalled by an upload.
// Classic script: shares one global scope with the other js/game files; loaded after ui.js and setup.js (REDUCED_MOTION), before loop.js.
const Transit = (() => {
  const root = document.createElement('div'); root.id = 'transit';
  root.innerHTML = '<div class="tr-iris"></div><div class="tr-door l"></div><div class="tr-door r"></div><div class="tr-rush"><i></i></div>'
    + '<div class="tr-card"><small></small><b></b><span class="tr-dots"><i></i><i></i><i></i></span></div>';
  document.getElementById('ui').appendChild(root);
  const $ = (s) => root.querySelector(s);
  const iris = $('.tr-iris'), doorL = $('.tr-door.l'), doorR = $('.tr-door.r'), rush = $('.tr-rush'), streaks = $('.tr-rush i'), card = $('.tr-card');
  // the iris is a mask with a round hole whose radius is a registered (so animatable) custom property; without it the iris is a plain fade
  let IRIS = false, irisAnim = null;
  try { CSS.registerProperty({ name: '--tr-r', syntax: '<length>', inherits: false, initialValue: '0px' }); IRIS = true; } catch (e) { IRIS = e && e.name === 'InvalidModificationError'; }   // already registered still works
  if (!IRIS) root.classList.add('no-mask');
  const MS = { iris: 560, doors: 620, rush: 640 }, REVEAL = { iris: 720, doors: 640, rush: 700 };
  const ms = (n) => (REDUCED_MOTION ? 1 : n);
  const KICKER = { train: 'Next stop', flight: 'Now flying to', lift: 'Going up to', door: 'Heading to' };
  const look = (kind) => (kind === 'lift' || kind === 'door' ? 'doors' : kind === 'train' || kind === 'flight' ? 'rush' : 'iris');
  let cur = 'iris', loops = [];
  // a promise for one anime.js WAAPI animation, with a timeout so a tab that stops animating can never hold a trip
  const play = (el, props, d) => new Promise((done) => { setTimeout(done, d + 400); anime.waapi.animate(el, Object.assign({ duration: d, onComplete: done }, props)); });
  const radius = ([x, y]) => Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 24;   // far enough to clear the farthest corner
  const irisTo = (from, to, d, easing) => {
    if (!IRIS) return play(iris, { opacity: to ? [1, 0] : [0, 1], ease: 'inOut(2)' }, d);
    if (irisAnim) irisAnim.cancel();
    irisAnim = iris.animate([{ '--tr-r': from + 'px' }, { '--tr-r': to + 'px' }], { duration: d, easing, fill: 'forwards' });
    return Promise.race([irisAnim.finished.catch(() => {}), new Promise((r) => setTimeout(r, d + 400))]);
  };

  // cover({ kind, color, name, at: [x, y] on screen }) -> Promise, resolved once the screen is fully covered
  function cover(o = {}) {
    cur = look(o.kind); root.className = 'on ' + cur;
    for (const l of loops) l.cancel(); loops = [];
    const col = new THREE.Color(o.color != null ? o.color : 0xf2c14e);
    root.style.setProperty('--tr-c', `rgb(${col.r * 255 | 0},${col.g * 255 | 0},${col.b * 255 | 0})`);
    card.querySelector('small').textContent = o.name ? KICKER[o.kind] || 'Heading to' : '';
    card.querySelector('b').textContent = o.name || '';
    card.style.opacity = 0;
    const d = ms(MS[cur]);
    let shut;
    if (cur === 'doors') shut = Promise.all([play(doorL, { transform: ['translateX(-101%)', 'translateX(0%)'], ease: 'out(3)' }, d), play(doorR, { transform: ['translateX(101%)', 'translateX(0%)'], ease: 'out(3)' }, d)]);
    else if (cur === 'rush') {
      loops.push(anime.waapi.animate(streaks, { transform: ['translateX(0%)', 'translateX(-50%)'], duration: 380, ease: 'linear', loop: true }));
      shut = play(rush, { transform: ['translateX(100%)', 'translateX(0%)'], ease: 'in(2)' }, d);
    } else {
      const at = o.at || [innerWidth / 2, innerHeight / 2];
      iris.style.setProperty('--tr-x', at[0] + 'px'); iris.style.setProperty('--tr-y', at[1] + 'px');
      shut = irisTo(radius(at), 0, d, 'cubic-bezier(.55,0,.75,.2)');
    }
    if (o.name) setTimeout(() => {   // the card comes up as the cover closes, and its dots keep moving for as long as the loading takes
      play(card, { opacity: [0, 1], transform: ['translateY(10px)', 'translateY(0px)'], ease: 'out(3)' }, ms(320));
      card.querySelectorAll('.tr-dots i').forEach((el, i) => loops.push(anime.waapi.animate(el, { transform: ['scale(.55)', 'scale(1)', 'scale(.55)'], opacity: [.35, 1, .35], duration: 900, delay: i * 150, ease: 'inOut(2)', loop: true })));
    }, d * .55);
    return shut;
  }
  // reveal({ at }) -> Promise, resolved once the world is fully showing again
  function reveal(o = {}) {
    const d = ms(REVEAL[cur]);
    play(card, { opacity: [getComputedStyle(card).opacity, 0], ease: 'out(2)' }, ms(180));
    let open;
    if (cur === 'doors') open = Promise.all([play(doorL, { transform: ['translateX(0%)', 'translateX(-101%)'], ease: 'inOut(3)' }, d), play(doorR, { transform: ['translateX(0%)', 'translateX(101%)'], ease: 'inOut(3)' }, d)]);
    else if (cur === 'rush') open = play(rush, { transform: ['translateX(0%)', 'translateX(-100%)'], ease: 'out(2)' }, d);
    else {
      const at = o.at || [innerWidth / 2, innerHeight / 2];
      iris.style.setProperty('--tr-x', at[0] + 'px'); iris.style.setProperty('--tr-y', at[1] + 'px');
      open = irisTo(0, radius(at), d, 'cubic-bezier(.25,.8,.35,1)');
    }
    return open.then(() => { for (const l of loops) l.cancel(); loops = []; root.className = ''; });
  }
  return { cover, reveal, ms: (kind) => ms(MS[look(kind)]) };
})();
// where the hero is on screen (chest height): the iris closes onto them and opens out from them
function heroOnScreen() {
  if (typeof hero === 'undefined' || !hero) return [innerWidth / 2, innerHeight / 2];
  const hd = charHead(hero), s = toScreen(hero.x, hd.y - .55, hd.z);
  return [s[0], s[1]];
}
