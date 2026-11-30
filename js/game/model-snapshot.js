// Still pictures of 3D models (glitch icons, TOKEN-1's HUD portrait), lit and graded like the world. One small renderer is shared by every
// picture, so a page full of icons never runs out of WebGL contexts. Browser only: window.ModelSnapshot.
(function () {
  const SIZE = { w: 240, h: 176 };
  const GRADE = .7 * .6;

  let renderer = null;

  const shared = (THREE) => {
    if (renderer) return renderer;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1); renderer.toneMapping = THREE.ACESFilmicToneMapping;
    return renderer;
  };

  // model: an Object3D; frame: { w, h, from: [x, y, z], at: [x, y, z], fov, keep }. Returns a canvas the caller sizes and places.
  // The model is disposed afterwards unless keep is set (a model sharing materials with the world).
  const take = (THREE, model, frame = {}) => {
    const TF = window.TokenFall, w = frame.w || SIZE.w, h = frame.h || SIZE.h, r = shared(THREE);
    r.setSize(w, h, false); r.toneMappingExposure = TF.post.exposure.value * GRADE;

    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(TF.hemi.color, TF.hemi.groundColor, TF.hemi.intensity));
    const key = new THREE.DirectionalLight(TF.sun.color, TF.sun.intensity); key.position.set(-3, 5, 6); scene.add(key);
    const rim = new THREE.DirectionalLight(0xc9b6ff, .3); rim.position.set(4, 2, -5); scene.add(rim);
    scene.add(model);

    const cam = new THREE.PerspectiveCamera(frame.fov || 30, w / h, .1, 50);
    cam.position.set(...(frame.from || [0, 1.2, 4.4])); cam.lookAt(...(frame.at || [0, .85, 0]));
    r.render(scene, cam);

    const out = document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').drawImage(r.domElement, 0, 0);
    scene.remove(model);
    if (!frame.keep) model.traverse((o) => { if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach((m) => m.dispose()); });
    return out;
  };

  const copy = (src, cssW, cssH) => {
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0);
    c.style.width = cssW + 'px'; c.style.height = cssH + 'px';
    return c;
  };

  window.ModelSnapshot = { take, copy };
})();
