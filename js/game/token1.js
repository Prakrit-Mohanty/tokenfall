// TOKEN-1, the broken lobby robot. It waits at its spot by the spawn under a beam until the player accepts the mission
// (walk up to it and the camera turns to it and it asks); then it follows, small while you walk and full size when you stop.
// Every minigame answer moves its accuracy (right +, wrong -), the player's final score, saved in the browser.
// Uses Token1Meter, Token1Follow, Token1Lines, Token1UI, the 'game' events (game-events.js) and its body (village-ai.js).
(function () {
  const STORE = { meter: 'tf.token1.meter', joined: 'tf.token1.joined', away: 'tf.token1.away' };
  const HEAD = 2.25;
  const LOBBY_SCALE = .8;

  const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch (err) { console.warn('TOKEN-1 could not save', k, err); } };
  const tag = (stage) => (stage < 4 ? '<span class="t1-tag">unverified</span>' : '');

  const makeBeam = (TF, x, z) => {
    const { THREE } = TF, g = new THREE.Group(); g.userData.dyn = true; g.position.set(x, 0, z);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.75, 1, 5, 24, 1, true), mat); beam.position.y = 2.5; g.add(beam);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.85, 1.1, 32), mat.clone()); ring.rotation.x = -Math.PI / 2; ring.position.y = .04; ring.material.opacity = .5; g.add(ring);
    TF.scene.add(g);
    return { g, pulse: (t) => { ring.scale.setScalar(1 + Math.sin(t * 3) * .08); beam.material.opacity = .12 + Math.sin(t * 2) * .05; } };
  };

  const install = (TF) => {
    const M = window.Token1Meter, F = window.Token1Follow, L = window.Token1Lines, ui = window.Token1UI.create(), v3 = new TF.THREE.Vector3();
    const forceIntro = new URLSearchParams(location.search).has('intro');
    let meter = M.load(read(STORE.meter)), joined = read(STORE.joined) === '1' && !forceIntro, away = read(STORE.away) === '1';
    let started = false;
    let inGame = false, run = null, parts = null, bot = null, home = null, beam = null, ready = false;
    let shown = 1, size = 1, still = 0, lastHero = null, heroFacing = null, intro = null, introDone = false;
    const slot = () => F.slotFor(TF.hero, heroFacing);
    const inter = { x: 0, z: 0, r: 0, label: 'TOKEN-1', verb: 'Talk', act: () => (joined ? guide() : startIntro()) };
    const stage = () => M.stage(meter);
    // what other games may ask of TOKEN-1: is it with the player, how sure is it, and a toast to say a hint in (shown over a minigame, takes no keys)
    TF.token1 = { get joined() { return joined; }, get accuracy() { return meter.accuracy; }, get unsure() { return M.isUnsure(meter.accuracy); }, misleads: (roll) => joined && M.hintMisleads(meter.accuracy, roll), say: (title, html, ms) => ui.toast(title, html, ms) };
    const stageLine = () => `${M.STAGES[stage()].line} ${tag(stage())}`;

    const screenAt = (x, y, z) => {
      const p = v3.set(x, y, z).project(TF.camera), r = TF.renderer.domElement.getBoundingClientRect();
      return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height, ok: p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1 };
    };
    const headPoint = () => (bot ? screenAt(bot.x, HEAD * LOBBY_SCALE * size * shown, bot.z) : ui.iconPoint());
    const present = () => !(joined && away) && !inGame && !(joined && TF.locked) && !TF.traveling;
    const refreshHud = () => { ui.showHud(joined); ui.setHud({ accuracy: meter.accuracy, stage: stage(), stageName: M.STAGES[stage()].name, away }); };
    const speak = (html, ms) => { if (present()) ui.say(html, ms); };

    // ---- first meeting: camera on TOKEN-1, its lines, then the mission card ----
    // not while a click-to-walk is under way: running past on a trip the player chose (a card on the lobby map: the train) is not walking up to him
    const canIntro = () => !joined && !intro && !TF.talking && !TF.traveling && !TF.locked && !TF.walking && !ui.cardOpen() && TF.zone === 'lobby';
    const startIntro = () => {
      if (!canIntro()) return;
      intro = 'pan'; introDone = true; ui.hideSay(); TF.lockPlayer(true);
      const { THREE } = TF;
      const shot = F.introShot({ hero: TF.hero, home, follow: CAM_VIEWS[camView] });
      TF.cameraTo(new THREE.Vector3(...shot.pos), new THREE.Vector3(...shot.look), 900, shot.fov || undefined);
      setTimeout(() => { intro = 'talk'; TF.talk('TOKEN-1', L.INTRO); }, 950);
    };
    const endIntro = () => { intro = null; TF.cameraRestore(700); TF.lockPlayer(false); };
    const missionCard = () => {
      intro = 'card';
      const m = L.MISSION, games = L.missionParts(window.EncounterScript.PARTS).map((x) => `<div>${x}</div>`).join('');
      ui.showCard(m.title, `<div class="t1-meet"><div class="t1-ring s${stage()}" style="--t1-p:${meter.accuracy}"><div id="t1-meet-face"></div></div>
          <p>TOKEN-1 is the AI helper for every Calfus office. An update told to <i>make him faster</i> pulled out his five parts, and now he is at <b class="t1-bad">${meter.accuracy}% accuracy</b>: sure of everything, right about almost nothing. Take him office to office and win each part back from a game.</p></div>
        <div class="t1-steps">${m.rules(M.METER).map(([ic, a, b], i) => `<div class="t1-step"><span class="t1-ic">${ic}</span>${a}<br><b class="${['t1-gold', 't1-good', 't1-gold'][i]}">${b}</b></div>`).join('')}</div>
        <div class="t1-games">${games}</div>`, null,
      [{ label: m.later, key: 'Escape', act: decline }, { label: m.accept, key: 'Enter', primary: true, act: accept }], 'NEW MISSION');
      const slot = document.getElementById('t1-meet-face'); if (slot) slot.appendChild(ui.face(56, stage()));
    };
    const accept = () => {
      joined = true; away = false; write(STORE.joined, '1'); write(STORE.away, '0');
      endIntro(); ui.mark(false); beam.g.visible = false; refreshHud(); ui.bump();
      TF.banner('Mission accepted', 'Fix TOKEN-1');
      setTimeout(() => askWay(() => speak('Yay! First stop: the Crescent Bay door, through the Pune gate. I will follow you. <span class="t1-tag">probably</span>', 5000)), 900);
    };
    // whether to draw the light ribbon to the next office (guide-path.js): asked once, the first time you are with him; the path button or Settings changes it later
    let askedWay = false;
    const askWay = (otherwise) => {
      askedWay = true;
      if (!TF.guide || TF.guide.state !== 'unasked') { if (otherwise) otherwise(); return; }
      const W = L.WAY, answer = (on) => () => { TF.guide.set(on); setTimeout(() => speak(on ? W.yesLine : W.noLine, 5000), 400); };
      ui.showCard(W.title, `<p>${W.body}</p>`, null, [{ label: W.no, key: 'Escape', act: answer(false) }, { label: W.yes, key: 'Enter', primary: true, act: answer(true) }], 'DIRECTIONS');
    };
    const canAskWay = () => joined && !askedWay && !intro && still > 1 && !TF.talking && !TF.traveling && !TF.locked && !ui.cardOpen() && TF.guide && TF.guide.state === 'unasked';
    const decline = () => { endIntro(); setTimeout(() => speak('Okay! I will wait right here. Press <b>E</b> when you are ready.', 4500), 700); };

    // ---- after joining: help, sending away, the minigames ----
    // Ask TOKEN-1 (E on him, or his HUD): who he is right now (his face, his repair level), his score (an accuracy ring, right and wrong
    // answers, the repair pips), each of his five missing parts with its game, where that is and whether you have it back, and his own
    // (confidently wrong) word on things. The parts' places: E.PARTS; found ones: the Glitch Log's store (encounter.js, tf.token1.modules).
    const PLACES = { carrom: ['🏢', 'Calfus HQ', 'Pune portal'], kitchen: ['☕', 'Token Brew', 'the lobby'], bridge: ['🏙', 'ABZ, 15th floor', 'Pune portal'],
      jenga: ['🚆', 'Bengaluru office', 'train or flight'], gallery: ['🌳', 'The lobby lawn', 'by Home'] };
    const guide = () => {
      if (ui.cardOpen()) return;
      const f = M.finalScore(meter), sg = stage(), E = window.EncounterScript;
      let got = []; try { got = E ? E.loadModules(read('tf.token1.modules')) : []; } catch (e) { got = []; }
      const parts = E ? E.MODULE_ORDER.map((id) => Object.entries(E.PARTS).find(([, p]) => p.id === id)).filter(Boolean) : [];
      const rows = parts.map(([game, p]) => { const have = got.includes(p.id), [pi, place, how] = PLACES[game] || ['•', p.where, ''];
        return `<div class="t1a-part${have ? ' got' : ''}"><span class="t1a-ic">${p.icon}</span><span class="t1a-pn"><b>${p.name}</b><span>${p.game}</span></span>` +
          `<span class="t1a-place"><i>${pi}</i><span><b>${place}</b>${how ? `<span>${how}</span>` : ''}</span></span><span class="t1a-st">${have ? '✓ Found' : 'Missing'}</span></div>`; }).join('');
      const pips = M.STAGES.map((s, i) => `<i class="${i <= sg ? 'on' : ''}" title="${s.name}"></i>`).join('');
      ui.showCard('Ask TOKEN-1', `<div class="t1a s${sg}">
        <div class="t1a-top"><div class="t1a-face" id="t1a-face"></div><div class="t1a-who"><span class="t1a-title">Ask TOKEN-1</span><span class="t1a-sub">Your AI helper, ${got.length ? 'getting better' : 'missing his parts'}</span></div><span class="t1a-badge">${M.STAGES[sg].name}</span></div>
        <div class="t1a-stats">
          <div class="t1a-tile"><div class="t1a-ring" style="--p:${f.accuracy}"><div>${f.accuracy}%</div></div><span class="t1a-lab">Accuracy</span></div>
          <div class="t1a-tile"><div class="t1a-rw"><span class="t1a-good">✓ ${f.correct}</span><span class="t1a-bad">✗ ${f.wrong}</span></div><span class="t1a-lab">Right · wrong</span></div>
          <div class="t1a-tile"><div class="t1a-rep"><b>${sg + 1} / ${M.STAGES.length}</b><div class="t1a-pips">${pips}</div></div><span class="t1a-lab">Repair level</span></div>
        </div>
        <div class="t1a-head"><span>His missing parts</span><span class="t1a-count">${got.length} / ${parts.length} found</span></div>
        <div class="t1a-parts">${rows}</div>
        <div class="t1a-says"><span class="t1a-quote">TOKEN-1 says</span>"${M.STAGES[sg].line}" ${tag(sg)}</div>
      </div>`, null, [{ label: 'Got it', key: 'Enter', primary: true, act: () => {} }]);
      const c = document.querySelector('#t1 .t1-card'); if (c) c.classList.add('t1-ask');
      const slot = document.getElementById('t1a-face'); if (slot) slot.appendChild(ui.face(56, sg));
    };

    const toggleAway = () => {
      if (ui.cardOpen() || !joined) return;
      const head = headPoint(), icon = ui.iconPoint();
      ui.hideSay();
      if (!away) {
        away = true; write(STORE.away, '1'); refreshHud();
        ui.fly(head, { x: head.x + 80, y: -60 }, stage(), () => ui.bump());
        return;
      }
      const s = slot(); bot = Object.assign({}, bot, { x: s.x, z: s.z });
      ui.fly(icon, headPoint(), stage(), () => { away = false; write(STORE.away, '0'); refreshHud(); speak(stageLine()); });
    };

    const onAnswer = (correct) => {
      const before = stage();
      meter = M.applyAnswer(meter, correct); write(STORE.meter, M.save(meter)); refreshHud();
      ui.float(correct ? `+${M.METER.up}%` : `−${M.METER.down}%`, correct, ui.iconPoint());
      if (!run) return;

      const k = correct ? 'right' : 'wrong';
      run = Object.assign({}, run, { [k]: run[k] + 1 }, stage() > before ? { stageUp: stage() } : {});
    };

    const onStart = (game) => {
      inGame = true; ui.hideSay();
      if (!joined) return;

      run = { game, before: meter.accuracy, right: 0, wrong: 0, stageUp: null };
      // no how-to card here: each minigame's own intro card (js/game/intro-screen.js) explains the rules
    };

    const onEnd = () => {
      inGame = false; ui.closeToast();
      const r = run; run = null;
      if (!r || r.right + r.wrong === 0) return;

      const d = meter.accuracy - r.before;
      ui.toast('Run complete', `<div class="t1-steps"><div class="t1-step">This run<br><b><span class="t1-good">${r.right} ✔</span> · <span class="t1-bad">${r.wrong} ✘</span></b></div><div class="t1-step">Accuracy<br><b class="${d >= 0 ? 't1-good' : 't1-bad'}">${r.before}% → ${meter.accuracy}%</b></div><div class="t1-step">Final score<br><b class="t1-gold">${meter.accuracy}</b></div></div>`);
      if (r.stageUp !== null) { TF.banner('TOKEN-1 repaired', M.STAGES[r.stageUp].name); setTimeout(() => speak(`${M.STAGES[r.stageUp].line} ${tag(r.stageUp)}`, 5600), 1400); }
    };

    TF.token1 = { joined: () => joined, accuracy: () => meter.accuracy };

    TF.on('game', (e) => {
      if (e.phase === 'start') onStart(e.game);
      else if (e.phase === 'answer' && joined) onAnswer(e.correct);
      else if (e.phase === 'end') onEnd();
    });

    TF.on('boot', () => {
      parts = VAI_TOKEN1.parts;
      if (!parts) { console.error('TOKEN-1: no body was built, the companion is off'); return; }

      home = { x: parts.g.position.x, z: parts.g.position.z };
      bot = { x: home.x, z: home.z, heading: 0, stuck: 0, moving: false };
      beam = makeBeam(TF, home.x, home.z); beam.g.visible = !joined; ui.mark(!joined);
      INTER.push(inter); ui.onIconClick(toggleAway); refreshHud(); ready = true;
      (window.TokenFallStart || Promise.resolve()).then(() => { started = true; });
    });

    const waitAtHome = (t, dt) => {
      const look = Math.atan2(TF.hero.x - bot.x, TF.hero.y - bot.z);
      bot = Object.assign({}, bot, { x: home.x, z: home.z, moving: false, heading: bot.heading + Math.atan2(Math.sin(look - bot.heading), Math.cos(look - bot.heading)) * Math.min(1, dt * 4) });
      beam.pulse(t);
      if (intro === 'talk' && !TF.talking) missionCard();
    };

    const follow = (dt) => {
      const hero = TF.hero;
      if (shown < .02 && !present()) { const s = slot(); bot = Object.assign({}, bot, { x: s.x, z: s.z }); return; }
      bot = F.step({ bot, target: slot(), home: { x: hero.x, z: hero.y }, dt, isBlocked: (x, z) => TF.blocked(x, z, .4) });
      if (bot.moving) return;
      const look = Math.atan2(hero.x - bot.x, hero.y - bot.z);
      bot = Object.assign({}, bot, { heading: bot.heading + Math.atan2(Math.sin(look - bot.heading), Math.cos(look - bot.heading)) * Math.min(1, dt * 4) });
    };

    TF.life.push((t, dtRaw) => {
      if (!ready) return;
      const hero = TF.hero, dt = Math.min(.1, dtRaw);
      const moved = lastHero ? Math.hypot(hero.x - lastHero.x, hero.y - lastHero.z) : 0;
      if (heroFacing === null) heroFacing = Math.atan2(...({ up: [0, -1], right: [1, 0], left: [-1, 0] }[hero.dir] || [0, 1]));
      if (lastHero && moved / dtRaw < F.FOLLOW.teleport) heroFacing = F.facingToward(heroFacing, { vx: (hero.x - lastHero.x) / dtRaw, vz: (hero.y - lastHero.z) / dtRaw }, dt);
      still = moved < 1e-3 ? still + dt : 0; lastHero = { x: hero.x, z: hero.y };

      // the first meeting starts when you walk up to him, at a free moment (no dialog, fade, card or locked player)
      if (started && !introDone && F.meets(hero, home) && canIntro()) startIntro();
      if (canAskWay() && document.getElementById('ui').dataset.play !== '1') askWay();   // joined before this question existed: asked once, at a quiet moment
      if (joined) follow(dt); else waitAtHome(t, dt);

      const want = present() ? 1 : 0, wantSize = joined ? F.sizeFor(still) : 1;
      shown += (want - shown) * Math.min(1, dt * 8); size += (wantSize - size) * Math.min(1, dt * 6);
      const { g, body, arms, tip } = parts;
      const storey = floorAt(bot.x, bot.z);   // an upper floor (the airport's 1st floor stands 8 m up); a low step or deck is left as it was
      g.visible = shown > .02; g.position.set(bot.x, (1 - shown) * 3 + (storey > 1 ? storey : 0), bot.z); g.scale.setScalar(Math.max(.02, shown * size * LOBBY_SCALE)); g.rotation.y = bot.heading;
      body.position.y = .12 + Math.sin(t * 2.2) * .06;
      const waving = !bot.moving && (!joined || still >= F.FOLLOW.growAfter);
      arms[1].rotation.z = waving ? .6 + Math.sin(t * 8) * .5 : -.12; arms[0].rotation.z = waving ? -.1 : .12;
      tip.visible = Math.sin(t * 5) > -.3;
      const crowded = INTER.some((it) => it !== inter && it.r > 0 && Math.hypot(hero.x - it.x, hero.y - it.z) < it.r);   // another interactable is in reach: it gets the prompt
      inter.x = bot.x; inter.z = bot.z; inter.r = want && !intro && F.promptOn({ joined, still, crowded }) ? 2.2 : 0;   // 2.2: it parks about 1.7 away (its follow slot), so a smaller reach would rarely show the prompt
      const head = headPoint(); ui.mark(!joined && !intro && want); ui.placeSay(head); ui.placeMark(head);
    });
  };

  window.Token1 = { install };
})();
