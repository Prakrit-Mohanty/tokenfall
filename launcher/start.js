// Shows the start menus over the game: the launcher (launcher/tokenfall-launcher.js), the character pick (launcher/char-select-screen.js), then the
// username (launcher/username-screen.js; its Back returns to the pick). window.TokenFallStart resolves once the username is claimed, and main.js waits on it.
// The menus run as one, with no loading screen anywhere between them: each screen fades in over the one before, which goes only once it is covered
// (TokenFallMenus.goWhenCovered), so the game's loading screen underneath never shows; and the username card stays up, welcoming you, while the game
// makes the hero and draws its first frames, then fades straight onto it (window.TokenFallHandover, called by main.js).
// Deep links (?zone= / ?at=) and a reload of a tab that already got past the menus skip them: index.html decides that before the first paint (the
// tf-menu class on <html>, so the page opens on the launcher's own backdrop), and the game's loading screen shows instead.

// The rule between the menus: a screen that is done stays up until the next one has faded in over it (a later full-screen menu, fully opaque), then
// goes; 3 s at most. Watched frame by frame rather than timed, because making the next screen can hold the page up for a while (the pick draws its
// four characters first) and a timer would run out before that screen had even begun to fade in
window.TokenFallMenus = {
  goWhenCovered(el, then = () => el.remove()) {
    const t0 = performance.now();
    const tick = () => {
      if (!el.isConnected) return;
      let covered = false;
      for (let n = el.nextElementSibling; n && !covered; n = n.nextElementSibling) covered = n.matches('#charpick, #uname') && +getComputedStyle(n).opacity > .99;
      if (covered || performance.now() - t0 > 3000) then(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  },
};

window.TokenFallStart = new Promise((start) => {
  const el = document.getElementById('launcher');
  if (!document.documentElement.classList.contains('tf-menu')) { el.remove(); start(); return; }

  // the game listens on window; keep launcher keys from moving the hero or opening chat
  const swallow = (e) => e.stopPropagation();
  el.addEventListener('keydown', swallow);
  el.addEventListener('keyup', swallow);

  const launcher = TokenfallLauncher.mount(el, {
    onStart: () => {
      const pick = () => window.CharSelectScreen.run().then((id) => window.UsernameScreen.run({ character: id })).then((r) => (r && r.back ? pick() : r));
      pick().then((r) => {
        try { sessionStorage.setItem('tf.started', '1'); } catch (e) {}
        window.TokenFallHandover = r.leave;   // the welcome card fades onto the game when main.js has it running
        start();
      });
      window.TokenFallMenus.goWhenCovered(el, () => { launcher.destroy(); el.remove(); });   // the pick fades in over the launcher's last frame first
    },
  });
});
