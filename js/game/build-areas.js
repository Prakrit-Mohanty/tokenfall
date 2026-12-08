// TokenFall: builds every area: the HQ and ABZ offices, the airport, the US office, Pune and the Bengaluru office.
// Classic script: shares one global scope with the other js/game files, loaded in order by index.html.

function buildAreas() {
  for (const k in AREAS) AREAS[k].key = k;
  officeMaterials();
  tagBuilt('abz', () => buildABZ(AREAS.abz));   // before the office: the office builds every garland bead in one go at its end
  tagBuilt('lab', () => buildOffice(AREAS.lab));
  let a;
  tagBuilt('airport', () => buildAirport(AREAS.airport));
  tagBuilt('us', () => buildUS(AREAS.us));
  tagBuilt('pune', () => buildPune(AREAS.pune));
  tagBuilt('blr', () => buildBLR(AREAS.blr));   // the Bengaluru office, by train from the lobby (office-blr.js)
  // the HQ's fourth floor (office-hq4.js), last and on side streams, so nothing built before or after it moves
  const d0 = decorSeed, s0 = screenTurn; withSideRandom(() => tagBuilt('lab4', () => buildOffice4(AREAS.lab4))); decorSeed = d0; screenTurn = s0;
  tagBuilt('cb3', () => buildCB3(AREAS.cb3));
  withSideRandom(() => tagBuilt('carriage', () => CARRIAGE.build(AREAS.carriage)));   // the walk-in carriage at the station (carriage.js)
  withSideRandom(() => tagBuilt('stairs', () => STAIRS.build(AREAS.stairs)));   // the fire stairs (stairwell.js), on its own random stream   // Crescent Bay's third floor, up the lift (office-cb3.js); last of all, so nothing above it moves
  // the airport's 1st floor (and the ground floor's escalators and lift up to it): last, on a side stream, so nothing built before it moves
  withSideRandom(() => tagBuilt('airport1', () => buildAirportUpper(AREAS.airport1)));   // airport-upper.js
}
