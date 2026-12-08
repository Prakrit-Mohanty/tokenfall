// TokenFall: the travel transitions. Every trip hides its loading (the destination's sprite sheets going up to the GPU, its model files, its shader
// programs compiling on the first frames) under a cover that is part of the trip, not a black screen:
//   iris   (glowing portals, minigame doors): the world closes in on the hero in the portal's colour, and opens out from them on arrival
//   doors  (the lift, the fire stairs, the kitchen's staff door): two steel doors slide shut from the sides and part again
//   rush   (the train, a flight): a dark panel sweeps in with speed streaks and carries on out the other side
//   coach  (the walk-in carriage's door, carriage.js): a lacquered maroon carriage door, gold-lined, its arched window lit warm from inside,
//          swings shut on its brass hinges with a little bounce against the frame, then unlatches and swings open into the other side
// While covered, a card names where you are going and its dots keep pulsing. The doors, the rush, the card and the dots are transform/opacity
// animations on anime.js's WAAPI animator, so the browser's compositor runs them even while the main thread is stalled by an upload.
// Classic script: shares one global scope with the other js/game files; loaded after ui.js and setup.js (REDUCED_MOTION), before loop.js.
const Transit = (() => {
  const root = document.createElement('div'); root.id = 'transit';
  root.innerHTML = '<div class="tr-iris"></div><div class="tr-door l"></div><div class="tr-door r"></div><div class="tr-rush"><i></i></div>'
    + '<div class="tr-coach"><div class="cd"><i class="cd-hinge t"></i><i class="cd-hinge b"></i><div class="cd-line"></div><div class="cd-win"><i class="cd-cur l"></i><i class="cd-cur r"></i></div>'
    + '<div class="cd-panel"><b>1</b><small>TokenFall Railways</small></div><i class="cd-handle"></i></div><div class="cd-dim"></div></div>'
    + '<div class="tr-card"><small></small><b></b><span class="tr-dots"><i></i><i></i><i></i></span></div>';
  document.getElementById('ui').appendChild(root);
  const $ = (s) => root.querySelector(s);
  const iris = $('.tr-iris'), doorL = $('.tr-door.l'), doorR = $('.tr-door.r'), rush = $('.tr-rush'), streaks = $('.tr-rush i'), card = $('.tr-card'), coachDoor = $('.tr-coach .cd'), coachDim = $('.tr-coach .cd-dim');
  // the iris is a mask with a round hole whose radius is a registered (so animatable) custom property; without it the iris is a plain fade
  let IRIS = false, irisAnim = null;
  try { CSS.registerProperty({ name: '--tr-r', syntax: '<length>', inherits: false, initialValue: '0px' }); IRIS = true; } catch (e) { IRIS = e && e.name === 'InvalidModificationError'; }   // already registered still works
  if (!IRIS) root.classList.add('no-mask');
  const MS = { iris: 560, doors: 620, rush: 640, coach: 760 }, REVEAL = { iris: 720, doors: 640, rush: 700, coach: 900 };
  const ms = (n) => (REDUCED_MOTION ? 1 : n);
  const KICKER = { train: 'Next stop', flight: 'Now flying to', lift: 'Going up to', door: 'Heading to', carriage: 'All aboard' };
  const look = (kind) => (kind === 'carriage' ? 'coach' : kind === 'lift' || kind === 'door' ? 'doors' : kind === 'train' || kind === 'flight' ? 'rush' : 'iris');
  // the carriage door swings in 3D (keyframes and an overshooting easing anime's names do not cover): the browser's own animator, same timeout guard
  const swing = (el, frames, d, easing) => new Promise((done) => { setTimeout(done, d + 400); const a = el.animate(frames, { duration: d, easing, fill: 'forwards' }); a.finished.then(done, done); });
  let cur = 'iris', loops = [];
  // a promise for one anime.js WAAPI animation, with a timeout so a tab that stops animating can never hold a trip
  const play = (el, props, d) => new Promise((done) => { setTimeout(done, d + 400); anime.waapi.animate(el, Object.assign({ duration: d, onComplete: done }, props)); });
  const radius = ([x, y]) => Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 24;   // far enough to clear the farthest corner
  // the iris's centre: a point, or a function that gives it, followed every frame while the iris closes or opens. A trip pushes the camera in on
  // the hero as the iris closes and eases it back out as it opens, so the hero's face moves on screen; the circle stays on the face all the way
  let follow = 0;
  const centre = (at) => {
    cancelAnimationFrame(follow);
    const get = typeof at === 'function' ? at : () => at || [innerWidth / 2, innerHeight / 2];
    const put = () => { const [x, y] = get(); iris.style.setProperty('--tr-x', x + 'px'); iris.style.setProperty('--tr-y', y + 'px'); };
    put();
    if (typeof at === 'function') { const step = () => { put(); follow = requestAnimationFrame(step); }; follow = requestAnimationFrame(step); }
    return get();
  };
  const unfollow = () => cancelAnimationFrame(follow);
  const irisTo = (from, to, d, easing) => {
    if (!IRIS) return play(iris, { opacity: to ? [1, 0] : [0, 1], ease: 'inOut(2)' }, d);
    if (irisAnim) irisAnim.cancel();
    irisAnim = iris.animate([{ '--tr-r': from + 'px' }, { '--tr-r': to + 'px' }], { duration: d, easing, fill: 'forwards' });
    return Promise.race([irisAnim.finished.catch(() => {}), new Promise((r) => setTimeout(r, d + 400))]);
  };

  // cover({ kind, color, name, at: [x, y] on screen, or a function giving it each frame }) -> Promise, resolved once the screen is fully covered
  function cover(o = {}) {
    cur = look(o.kind); root.className = 'on ' + cur;
    for (const l of loops) l.cancel(); loops = [];
    const col = new THREE.Color(o.color != null ? o.color : 0xf2c14e);
    root.style.setProperty('--tr-c', `rgb(${col.r * 255 | 0},${col.g * 255 | 0},${col.b * 255 | 0})`);
    card.querySelector('small').textContent = o.name ? o.kicker || KICKER[o.kind] || 'Heading to' : '';
    card.querySelector('b').textContent = o.name || '';
    card.style.opacity = 0;
    const d = ms(MS[cur]);
    let shut;
    if (cur === 'coach') shut = Promise.all([   // swung shut from wide open, a small bounce as it meets the frame; the world behind dims as it closes
      swing(coachDoor, [{ transform: 'rotateY(-104deg)' }, { transform: 'rotateY(3deg)', offset: .82 }, { transform: 'rotateY(0deg)' }], d, 'cubic-bezier(.5,.05,.55,1)'),
      swing(coachDim, [{ opacity: 0 }, { opacity: .7 }], d, 'ease-in')]);
    else if (cur === 'doors') shut = Promise.all([play(doorL, { transform: ['translateX(-101%)', 'translateX(0%)'], ease: 'out(3)' }, d), play(doorR, { transform: ['translateX(101%)', 'translateX(0%)'], ease: 'out(3)' }, d)]);
    else if (cur === 'rush') {
      loops.push(anime.waapi.animate(streaks, { transform: ['translateX(0%)', 'translateX(-50%)'], duration: 380, ease: 'linear', loop: true }));
      shut = play(rush, { transform: ['translateX(100%)', 'translateX(0%)'], ease: 'in(2)' }, d);
    } else {
      const at = centre(o.at);
      shut = irisTo(radius(at), 0, d, 'cubic-bezier(.55,0,.75,.2)').then(unfollow);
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
    if (cur === 'coach') open = Promise.all([   // the latch gives (a nudge toward you), then it swings open away, easing to a stop
      swing(coachDoor, [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(4deg)', offset: .1 }, { transform: 'rotateY(-106deg)' }], d, 'cubic-bezier(.4,0,.2,1)'),
      swing(coachDim, [{ opacity: .7 }, { opacity: 0 }], d, 'ease-out')]);
    else if (cur === 'doors') open = Promise.all([play(doorL, { transform: ['translateX(0%)', 'translateX(-101%)'], ease: 'inOut(3)' }, d), play(doorR, { transform: ['translateX(0%)', 'translateX(101%)'], ease: 'inOut(3)' }, d)]);
    else if (cur === 'rush') { for (const l of loops) l.cancel(); loops = []; open = play(rush, { transform: ['translateX(0%)', 'translateX(-100%)'], ease: 'out(2)' }, d); }   // the streaks stop as the panel leaves: still scrolling, their double-width layer was composited over the first frames of the new place (15-35 ms frames back into the lobby)
    else {
      const at = centre(o.at);
      open = irisTo(0, radius(at) + 160, d, 'cubic-bezier(.25,.8,.35,1)').then(unfollow);   // a little extra: the face drifts while it opens
    }
    return open.then(() => { for (const l of loops) l.cancel(); loops = []; root.className = ''; });
  }
  return { cover, reveal, ms: (kind) => ms(MS[look(kind)]) };
})();
// where the hero's face is on screen: the iris closes onto it and opens out from it. Passed as the function itself (at: heroOnScreen), so the
// circle follows the face as the camera moves during the trip. charHead is the top of the head (where the name tag sits); the face is just below
function heroOnScreen() {
  if (typeof hero === 'undefined' || !hero) return [innerWidth / 2, innerHeight / 2];
  const hd = charHead(hero), s = toScreen(hero.x, hd.y - .22, hd.z);
  return [s[0], s[1]];
}
