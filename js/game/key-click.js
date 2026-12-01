/* Clickable key hints: any on-screen hint like "[Enter] Concept cards" or
   "[Esc] Skip" can be clicked with the mouse; it presses that key. */
(function () {
  const MAP = {
    enter: ['Enter', 'Enter', 13], esc: ['Escape', 'Escape', 27], space: [' ', 'Space', 32],
    tab: ['Tab', 'Tab', 9], '←': ['ArrowLeft', 'ArrowLeft', 37], '→': ['ArrowRight', 'ArrowRight', 39],
  };
  function keyOf(t) {
    t = (t || '').trim(); const l = t.toLowerCase();
    if (MAP[l]) return MAP[l];
    if (/^[a-z]$/.test(l)) return [l, 'Key' + l.toUpperCase(), l.toUpperCase().charCodeAt(0)];
    if (/^[0-9]$/.test(l)) return [l, 'Digit' + l, 48 + +l];
    return null;
  }
  const st = document.createElement('style');
  st.textContent = '#ui :has(> kbd), #ui kbd{pointer-events:auto;cursor:pointer}'
    + '#ui :has(> kbd):hover{filter:brightness(1.12)}';
  document.head.appendChild(st);
  document.addEventListener('click', (e) => {
    const t = e.target; if (!(t instanceof Element) || !t.closest('#ui')) return;
    // elements with their own click handling keep it
    if (t.closest('[data-a],[data-n],[data-k],button,a,input,select,textarea')) return;
    const kb = t.tagName === 'KBD' ? t : (t.closest(':has(> kbd)') || {}).querySelector?.(':scope > kbd');
    const k = kb && keyOf(kb.textContent); if (!k) return;
    e.preventDefault(); e.stopPropagation();
    const o = { key: k[0], code: k[1], keyCode: k[2], which: k[2], bubbles: true, cancelable: true };
    window.dispatchEvent(new KeyboardEvent('keydown', o));
    setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', o)), 60);
  }, true);
})();
