// The route the player follows round the offices: Crescent Bay, ABZ, Bengaluru, then Pleasanton. A stop is stamped when its minigame is won
// (finished with at least one star), and only once every stop before it is stamped. Pure: the ID card (id-card.js) reads it.
// When a minigame moves to another office, change its stop's game here; a stop with no game yet holds the route there.
// Browser: window.Route. Node: require('./route.js').
(function () {
  const STOPS = [
    { id: 'crescent', zone: 'lab', name: 'Crescent Bay', city: 'Pune', how: 'by the Pune portal', game: 'carrom', gameName: 'Carrom' },
    { id: 'abz', zone: 'abz', name: 'ABZ', city: 'Pune · 15th floor', how: 'by bike taxi or on foot', game: 'bridge', gameName: 'The Glass Bridge' },
    { id: 'blr', zone: 'blr', name: 'Bengaluru', city: 'Bengaluru', how: 'on the Bengaluru Express', game: 'jenga', gameName: 'Token Tower' },
    { id: 'us', zone: 'us', name: 'Pleasanton', city: 'California', how: 'on a flight from the airport', game: null, gameName: null },
  ];
  const MIN_STARS = 1;
  const STORE_WON = 'tf.route.won';

  const isWin = (e) => !!e && typeof e.game === 'string' && e.phase === 'end' && e.completed === true && (typeof e.stars !== 'number' || e.stars >= MIN_STARS);

  const progressOf = (stops, won) => {
    let done = 0;
    while (done < stops.length && stops[done].game && won.includes(stops[done].game)) done++;
    return { done, next: stops[done] || null };
  };
  const progress = (won) => progressOf(STOPS, won);

  const statusOf = (i, done) => (i < done ? 'done' : i === done ? 'next' : 'locked');

  const addWin = (won, game) => (won.includes(game) ? won.slice() : won.concat([game]));

  const loadWon = (raw) => {
    try {
      const v = JSON.parse(raw);
      if (!Array.isArray(v)) return [];
      return v.filter((g, i) => typeof g === 'string' && g && v.indexOf(g) === i);
    } catch (err) { return []; }
  };

  const api = { STOPS, STORE_WON, MIN_STARS, isWin, progress, progressOf, statusOf, addWin, loadWon };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else window.Route = api;
})();
