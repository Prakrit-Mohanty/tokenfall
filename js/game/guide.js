// The light ribbon's rules: its on/off setting, and the course it draws from the minimap's route (zone-maps.js way(), walk-to.js walkPath).
// Pure: guide-path.js draws it; token1.js asks whether you want it. Browser: window.Guide. Node: require('./guide.js').
(function () {
  const STORE = 'tf.guide.on';
  const FALLBACK_REACH = 2;
  const PASSED = .3;

  const readSetting = (raw) => (raw === '1' ? 'on' : raw === '0' ? 'off' : 'unasked');
  const writeSetting = (on) => (on ? '1' : '0');

  // course({ x, z }, [[x, z], ...]) -> [[x, z], ...] from your feet along what is left of the route, or null when there is nothing honest to draw
  const course = (hero, path) => {
    if (!Array.isArray(path) || !path.length) return null;
    const dist = (p) => Math.hypot(p[0] - hero.x, p[1] - hero.z);
    if (path.length === 1 && dist(path[0]) > FALLBACK_REACH) return null;   // walkPath's straight-line give-up: it would cut through walls

    let k = 0;
    for (let i = 1; i < path.length; i++) if (dist(path[i]) < dist(path[k])) k = i;
    const next = path[k + 1], pastK = next
      ? (next[0] - path[k][0]) * (hero.x - path[k][0]) + (next[1] - path[k][1]) * (hero.z - path[k][1]) > 0
      : dist(path[k]) < PASSED;
    const ahead = path.slice(pastK ? k + 1 : k);
    if (!ahead.length) return null;

    return [[hero.x, hero.z], ...ahead.map((p) => [p[0], p[1]])];
  };

  const api = { STORE, readSetting, writeSetting, course };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else window.Guide = api;
})();
