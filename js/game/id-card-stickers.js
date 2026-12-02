// The ID card's pictures (id-card.js): one die-cut sticker per office, the padlock for a locked stop and the card button's icon. Inline SVG.
// Browser: window.IdCardStickers.
(function () {
  const ART = {
    crescent: '<circle cx="50" cy="50" r="44" fill="#9fd8f5"/><circle cx="72" cy="30" r="9" fill="#ffe27a"/><rect x="30" y="34" width="26" height="40" rx="3" fill="#6b7fa8"/><rect x="52" y="44" width="20" height="30" rx="3" fill="#4f6390"/>' +
      [38, 46, 54, 62].map((y) => `<rect x="35" y="${y}" width="5" height="4" fill="#ffe7a8"/><rect x="45" y="${y}" width="5" height="4" fill="#ffe7a8"/>`).join('') +
      '<path d="M8 72q10-8 21 0t21 0t21 0t21 0V90H8z" fill="#3f8fd8"/><path d="M8 80q10-7 21 0t21 0t21 0t21 0" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>',
    abz: '<circle cx="50" cy="50" r="44" fill="#ffd9a8"/><rect x="36" y="12" width="28" height="72" rx="3" fill="#5f74a0"/><rect x="40" y="18" width="20" height="62" fill="#7d90b8"/>' +
      Array.from({ length: 8 }, (_, i) => `<rect x="43" y="${21 + i * 7}" width="6" height="4" fill="${i === 2 ? '#ffe27a' : '#cfe0f5'}"/><rect x="52" y="${21 + i * 7}" width="6" height="4" fill="#cfe0f5"/>`).join('') +
      '<path d="M50 5v8" stroke="#3d5080" stroke-width="3"/><circle cx="50" cy="5" r="3" fill="#e8322a"/><text x="68" y="34" font-size="14" font-weight="700" fill="#a8436a">15</text>',
    blr: '<circle cx="50" cy="50" r="44" fill="#d8ecc0"/><path d="M47 88L44 40L38 26M47 60L60 34L66 28M45 46L30 36" stroke="#d08a48" stroke-width="7" stroke-linecap="round" fill="none"/>' +
      '<path d="M53 88L52 44" stroke="#b9763c" stroke-width="5" stroke-linecap="round"/><g fill="#4f9a3a"><ellipse cx="26" cy="74" rx="9" ry="14"/><ellipse cx="74" cy="72" rx="10" ry="15"/></g>' +
      '<g fill="#fff3c4"><circle cx="34" cy="20" r="4"/><circle cx="62" cy="18" r="4"/><circle cx="48" cy="14" r="4"/></g>',
    us: '<circle cx="50" cy="50" r="44" fill="#ffe6b0"/><circle cx="50" cy="44" r="16" fill="#ffb347"/><path d="M6 70q22-22 44-6t44-4V94H6z" fill="#c9a35a"/><path d="M6 80q24-14 46-2t42-6V94H6z" fill="#8fbf5a"/>' +
      '<path d="M18 32h18M24 24l6 16" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>',
  };
  let uid = 0;
  const sticker = (id, size) => {
    const clip = `idc-clip-${uid++}`;
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><defs><clipPath id="${clip}"><circle cx="50" cy="50" r="44"/></clipPath></defs>` +
      `<circle cx="50" cy="52" r="48" fill="rgba(60,30,50,.25)"/><circle cx="50" cy="50" r="48" fill="#fff"/><g clip-path="url(#${clip})">${ART[id] || ''}</g></svg>`;
  };
  const LOCK = '<svg viewBox="0 0 12 12" width="18" height="18" aria-hidden="true"><rect x="2" y="5.5" width="8" height="6" rx="1.5" fill="currentColor"/><path d="M4 5.5V4a2 2 0 0 1 4 0v1.5" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>';
  const ICON = '<svg viewBox="0 0 30 22" aria-hidden="true"><rect x="1" y="1" width="28" height="20" rx="4" fill="#fbf0dc"/><rect x="1" y="1" width="28" height="5" rx="2" fill="#a8436a"/>' +
    '<rect x="4" y="9" width="8" height="9" rx="2" fill="#f2d6c2"/><rect x="15" y="10" width="11" height="2.5" rx="1" fill="#4a3040"/><rect x="15" y="14.5" width="8" height="2" rx="1" fill="#9a7a8a"/></svg>';

  window.IdCardStickers = { sticker, LOCK, ICON };
})();
