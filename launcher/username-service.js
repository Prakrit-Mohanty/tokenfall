// The username service: the only place the username screen (launcher/username-screen.js) talks to a back end. For now it is a stand-in that
// answers the way a server would (after a short wait, with names that are taken and reserved, and a name that can go between the check and the
// claim). To wire up the real back end, replace check() and claim() with requests that resolve to the same shapes; the screen needs no change.
//   validate(name)         → { ok: true, name } | { ok: false, reason: 'empty' | 'short' | 'long' | 'start' | 'chars' | 'edge' }   (instant, no server)
//   check(name)            → Promise<{ available: true } | { available: false, reason: 'taken' | 'reserved', suggestions: [names] }>   (rejects: unreachable)
//   claim(name, character) → Promise<{ ok: true, name } | { ok: false, reason: 'taken' | 'reserved', suggestions: [names] }>         (rejects: unreachable)
// Names are unique without regard to case. Try the screen's other states with ?names=offline (every call fails) or ?names=slow (2.5 s each).
// Browser: window.TokenFallNames. Node: require('./username-service.js') (validate and suggest need no browser).
(function () {
  const MIN = 3, MAX = 16;
  function validate(raw) {
    const name = String(raw == null ? '' : raw).trim();
    if (!name) return { ok: false, reason: 'empty' };
    if (name.length < MIN) return { ok: false, reason: 'short' };
    if (name.length > MAX) return { ok: false, reason: 'long' };
    if (!/^[a-z]/i.test(name)) return { ok: false, reason: 'start' };
    if (!/^[a-z0-9._]+$/i.test(name)) return { ok: false, reason: 'chars' };
    if (/[._]{2}/.test(name) || /[._]$/.test(name)) return { ok: false, reason: 'edge' };   // no "a..b", no trailing dot or underscore
    return { ok: true, name };
  }

  // ---- the stand-in back end: the lobby's own people already have their names, a few words are kept back ----
  const TAKEN = ['saanvi', 'riya', 'mehta', 'aarav', 'rosa_j', 'chaiwala', 'pixelpriya', 'bobby5', 'sudhanshu', 'neela', 'kavya.n', 'rohan.b', 'divya.s',
    'rahul.k', 'meera_s', 'devansh', 'tanvi.p', 'omkar_s', 'neha.j', 'ananya.r', 'kabir_m', 'sneha.d', 'sana.k', 'arjun_p', 'player', 'guest', 'gamer'];
  const RESERVED = ['admin', 'administrator', 'moderator', 'mod', 'token1', 'tokenfall', 'calfus', 'system', 'support', 'root', 'staff'];
  const KEY = 'tokenfall.names.claimed';   // names claimed in this browser, so the stand-in remembers them like a server would
  const claimed = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
  const isReserved = (n) => RESERVED.includes(n.toLowerCase());
  const isTaken = (n) => { const k = n.toLowerCase(); return TAKEN.includes(k) || claimed().includes(k); };

  // three free names close to the one asked for: the character's name added, a number, a dot form
  function suggest(name, character, taken = isTaken) {
    const base = (String(name).toLowerCase().replace(/[^a-z0-9._]/g, '').replace(/[._]+$/, '') || 'player').slice(0, MAX - 4);
    let h = 7; for (const c of base) h = (h * 31 + c.charCodeAt(0)) % 997;
    const tries = [`${base}_${character || 'ai'}`, `${base}${10 + (h % 89)}`, `${base}.pune`, `the.${base}`, `${base}_${(h % 9) + 1}x`, `${base}.ai`, `${base}${100 + (h % 899)}`];
    const out = [];
    for (const t of tries) { const v = validate(t.slice(0, MAX)); if (v.ok && !taken(v.name) && !isReserved(v.name) && !out.includes(v.name)) out.push(v.name); if (out.length === 3) break; }
    return out;
  }

  const mode = (() => { try { return new URLSearchParams(location.search).get('names'); } catch (e) { return null; } })();
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const lag = () => wait(mode === 'slow' ? 2500 : 300 + Math.random() * 350);
  const reach = () => { if (mode === 'offline') throw new Error('The name server could not be reached'); };

  async function check(name, character) {
    await lag(); reach();
    if (isReserved(name)) return { available: false, reason: 'reserved', suggestions: suggest(name, character) };
    if (isTaken(name)) return { available: false, reason: 'taken', suggestions: suggest(name, character) };
    return { available: true };
  }
  async function claim(name, character) {
    await lag(); reach();
    if (isReserved(name)) return { ok: false, reason: 'reserved', suggestions: suggest(name, character) };
    if (isTaken(name)) return { ok: false, reason: 'taken', suggestions: suggest(name, character) };
    try { localStorage.setItem(KEY, JSON.stringify([...claimed(), name.toLowerCase()])); } catch (e) {}
    return { ok: true, name };
  }

  const api = { MIN, MAX, validate, suggest, check, claim };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else window.TokenFallNames = api;
})();
