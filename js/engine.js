// The renderer: linear light, studio reflections, soft shadows and a camera lens (depth of field).
// Everything runs live, every frame. Four quality levels; the page steps down by itself when frames get slow.
//   3 full   2 fewer pixels   1 no lens blur   0 light (phones, old browsers): drawn straight to the screen
// ?q=0..3 in the address fixes a level.
(function () {
const ENG = window.ENG = {}, ask = new URLSearchParams(location.search).get('q');
const NOISE = 'fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))))';
const SHOULDER = 'vec3 shoulder(vec3 c){ return mix(c, 1. - exp(-(c - .72)/.28)*.28, step(.72, c)); }';   // bright parts roll off instead of clipping

ENG.start = function (canvas) {
  const small = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820;
  let R = null, q = ask !== null ? +ask : small ? 0 : 3;
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe || !(probe.getExtension('EXT_color_buffer_float') || probe.getExtension('EXT_color_buffer_half_float'))) q = 0;
  const lite = q === 0, C = THREE.ShaderChunk;

  // Soft shadows that sharpen where an object touches the ground, in place of the stock filter.
  // shadowRadius carries two numbers: softness (0-99) + 100 * strength (0-100).
  { const k = 'shadowmap_pars_fragment', s = C[k], a = s.indexOf('float getShadow('), b = s.indexOf('vec2 cubeToUV'), n1 = lite ? 8 : 14, n2 = lite ? 12 : 22;
    C[k] = s.slice(0, a) + `
  vec2 vog(int i, float n, float r){ float t = float(i)*2.399963 + r; return sqrt((float(i)+.5)/n)*vec2(cos(t), sin(t)); }
  float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
    float strength = floor(shadowRadius/100.)/100.; if (strength <= 0.) return 1.;
    shadowCoord.xyz /= shadowCoord.w; shadowCoord.z += shadowBias;
    vec2 q = abs(shadowCoord.xy - .5); if (q.x > .5 || q.y > .5 || shadowCoord.z > 1.) return 1.;
    float r = ${NOISE}*6.2831853, R = mod(shadowRadius,100.)/1000., sum = 0., n = 0.;
    for (int i=0;i<${n1};i++){ float z = unpackRGBAToDepth(texture2D(shadowMap, shadowCoord.xy + vog(i,${n1}.,r)*R)); if (z < shadowCoord.z){ sum += z; n += 1.; } }
    if (n < 1.) return 1.;
    float pen = clamp((shadowCoord.z - sum/n)*R*14., 1.3/shadowMapSize.x, R), l = 0.;
    for (int i=0;i<${n2};i++) l += step(shadowCoord.z, unpackRGBAToDepth(texture2D(shadowMap, shadowCoord.xy + vog(i,${n2}.,r)*pen)));
    return mix(1., l/${n2}., (1. - smoothstep(.42,.5,max(q.x,q.y)))*strength);
  }
  ` + s.slice(b); }
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', SHOULDER + '\nvec3 CustomToneMapping( vec3 color ) { return shoulder(color*toneMappingExposure); }');

  R = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: lite, powerPreference: 'high-performance' });
  R.setClearColor(0, 0); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  if (lite) { R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.CustomToneMapping; }
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 500);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, .4), sun = new THREE.DirectionalLight(0xffffff, 1), lamp = new THREE.PointLight(0xffffff, 0, 12, 2);
  S.add(hemi, sun, sun.target, lamp);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(lite ? 1024 : 2048); sun.shadow.bias = -.0012; sun.shadow.normalBias = .03; sun.shadow.camera.near = .5; sun.shadow.camera.far = 60;

  // ---------- post: lens blur by distance from the focus plane, highlights, sRGB, fine paper grain ----------
  let ms, gather, quadS, quadG, quadF; const oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), U = {};
  const VS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy,0.,1.); }';
  const DEPTH = `uniform sampler2D d; uniform float zn, zf, f, a; float z(vec2 p){ float v = texture2D(d,p).r; return v >= .99999 ? 260. : zn*zf/(zf - v*(zf-zn)); } float coc(float v){ return clamp(abs(1./f - 1./v)*f*a - sharp, 0., MAXR); }`;
  const quad = (fs, uniforms) => { const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: fs, blending: THREE.NoBlending, depthTest: false, depthWrite: false, transparent: true }), o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); o.frustumCulled = false; s.add(o); return s; };
  if (!lite) {
    for (const k of ['t', 'd', 'g']) U[k] = { value: null }; for (const k of ['zn', 'zf', 'f', 'a', 'e', 'blur']) U[k] = { value: 1 }; U.px = { value: new THREE.Vector2() }; U.rad = { value: 20 }; U.sharp = { value: 1 };
    quadG = quad(DEPTH.replace(/MAXR/g, 'rad').replace('uniform float zn', 'uniform float rad, sharp, zn') + `
      varying vec2 u; uniform sampler2D t; uniform vec2 px;
      void main(){ float c0 = z(u), k0 = coc(c0); vec4 s = texture2D(t,u); float near = k0;
        for (int i=0;i<8;i++){ float th = float(i)*.785398; float v = z(u + rad*.7*vec2(cos(th),sin(th))*px); if (v < c0) near = max(near, coc(v)); }
        if (near < .1) { gl_FragColor = s; return; }
        vec4 s0 = s; float R = min(rad, near*1.1 + 1.);   // look only as far as the blur reaches: small blurs stay clean
        float n = 1., r0 = ${NOISE}*6.2831853;
        for (int i=0;i<48;i++){ float r = sqrt((float(i)+.5)/48.)*R, th = float(i)*2.399963 + r0; vec2 p = u + r*vec2(cos(th),sin(th))*px; float cz = z(p), ck = coc(cz); if (cz > c0) ck = min(ck, k0 + .5); float w = smoothstep(r-1.5, r+1.5, ck); s += min(texture2D(t,p), vec4(1.7,1.7,1.7,1.))*w; n += w; }
        gl_FragColor = mix(s0, s/n, smoothstep(.1, .8, near)); }`, U);
    quadF = quad(DEPTH.replace(/MAXR/g, 'rad').replace('uniform float zn', 'uniform float rad, sharp, zn') + SHOULDER + `
      varying vec2 u; uniform sampler2D g; uniform vec2 px; uniform float e, blur;
      void main(){ vec4 s = texture2D(g,u); float k = blur*smoothstep(1.,3.,coc(z(u)));
        if (k > 0.) { vec4 b = s*2.; for (int i=0;i<8;i++){ float th = float(i)*.785398; b += texture2D(g, u + (i-(i/2)*2 == 0 ? 1.2 : 2.)*vec2(cos(th),sin(th))*px); } s = mix(s, b/10., k); }
        vec3 c = s.a > .001 ? shoulder(s.rgb/s.a*e) : vec3(0.);
        c = mix(c*12.92, 1.055*pow(max(c,vec3(1e-5)), vec3(1./2.4)) - .055, step(.0031308, c));
        c += (fract(sin(dot(gl_FragCoord.xy*1.7, vec2(39.34,11.13)))*4358.5)-.5)*.012;
        gl_FragColor = vec4(clamp(c,0.,1.)*s.a, s.a); }`, U);
  }
  let W = 1, H = 1, D = 1;
  const BUDGET = [1.6e6, 1.5e6, 2.1e6, 3.6e6];   // most pixels drawn at each level
  function size(w, h) {
    W = w; H = h; D = Math.min(devicePixelRatio || 1, 2, Math.sqrt(BUDGET[q] / (w * h))); D = Math.max(D, .75);
    R.setPixelRatio(D); R.setSize(w, h, false);
    if (lite) return;
    const bw = Math.floor(w * D), bh = Math.floor(h * D), half = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    if (ms) { ms.depthTexture.dispose(); ms.dispose(); gather.dispose(); }
    ms = new THREE.WebGLMultisampleRenderTarget(bw, bh, half); ms.samples = 4; ms.depthTexture = new THREE.DepthTexture(bw, bh, THREE.UnsignedIntType);
    gather = new THREE.WebGLRenderTarget(bw, bh, Object.assign({ depthBuffer: false }, half));
    U.px.value.set(1 / bw, 1 / bh); U.rad.value = Math.max(8, Math.min(34, 17 * D * h / 768)); U.sharp.value = 1.1 * D * h / 768;   // everything within this many pixels of blur counts as sharp
  }
  const info = {}, tally = () => { info.calls = R.info.render.calls; info.triangles = R.info.render.triangles; };
  function draw({ focus = 10, aperture = 0, exposure = 1 }) {
    if (lite) { R.toneMappingExposure = exposure; R.render(S, cam); tally(); return; }
    const lens = q > 1 && aperture > 0;
    R.setRenderTarget(ms); R.clear(); R.render(S, cam); tally();
    U.d.value = ms.depthTexture; U.t.value = ms.texture; U.zn.value = cam.near; U.zf.value = cam.far; U.f.value = focus; U.a.value = aperture * H * D; U.e.value = exposure; U.blur.value = lens ? 1 : 0;
    if (lens) { R.setRenderTarget(gather); R.render(quadG, oc); U.g.value = gather.texture; } else U.g.value = ms.texture;
    R.setRenderTarget(null); R.clear(); R.render(quadF, oc);
  }
  // Step down when frames stay slow. Pauses (a hidden tab, a scene being built) do not count.
  let slow = 0, seen = 0, hold = 1.5;
  function pace(dt) {
    if (ask !== null) return false;
    if (hold > 0) { hold -= dt; return false; }
    if (dt > .3) return false;
    seen++; slow += dt; if (seen < 45) return false;
    const avg = slow / seen; seen = slow = 0;
    if (avg > .027 && q > 1) { q--; hold = 1.5; return true; }
    return false;
  }

  // ---------- the room that objects reflect: a few soft boxes, coloured per scene, cached ----------
  const envs = {}, L = h => new THREE.Color(h).convertSRGBToLinear();
  function studio(top = '#ffffff', side = '#dfe9ee', floor = '#c9d4d8', warm = null, I = .2) {
    const key = [top, side, floor, warm, I].join(); if (envs[key]) return envs[key];
    const r = new THREE.Scene(), b = (c, i, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: L(c).multiplyScalar(i * I), side: THREE.DoubleSide, toneMapped: false })); m.position.set(x, y, z); r.add(m); };
    b(side, .75, 40, 24, 40, 0, 8, 0); b(floor, .7, 38, .1, 38, 0, -3.5, 0); b(top, 5, 14, .1, 9, 2, 18, 4); b(top, 4, .1, 9, 12, 18, 8, 2); b(warm || top, 2.2, .1, 14, 7, -18, 7, -5); b('#06222e', 1, 10, 8, .1, -4, 1, 19);
    const p = new THREE.PMREMGenerator(R), tm = R.toneMapping; R.toneMapping = THREE.NoToneMapping; envs[key] = p.fromScene(r, .02).texture; R.toneMapping = tm; p.dispose(); return envs[key];
  }
  // Light the world for one scene. shade (0-1) fades the shadows while a scene comes and goes.
  const mtx = new THREE.Matrix4(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  function light(st, frame, shade) {
    const s = st.sun, h = st.hemi;
    S.environment = studio(...st.env); hemi.color.copy(L(h[0])); hemi.groundColor.copy(L(h[1])); hemi.intensity = h[2];
    sun.color.copy(L(s[0])); sun.intensity = s[1]; const tgt = s[5] || [0, 0, 0];
    sun.position.set(...s[2]).add(v.set(...tgt)).applyMatrix4(frame); sun.target.position.set(...tgt).applyMatrix4(frame);
    const c = sun.shadow.camera, k = s[3]; if (c.right !== k) { c.left = c.bottom = -k; c.right = c.top = k; c.updateProjectionMatrix(); }
    sun.shadow.radius = Math.min(99, s[4]) + 100 * Math.round(100 * shade); sun.castShadow = true;
  }
  function lampAt(frame, p, col, int, dist = 12) { lamp.intensity = int; if (int) { lamp.color.copy(L(col)); lamp.position.set(...p).applyMatrix4(frame); lamp.distance = dist; } }
  Object.assign(ENG, { R, S, cam, sun, hemi, lamp, lite, size, draw, pace, info, studio, light, lampAt, L, rest: () => { hold = Math.max(hold, .8); }, get q() { return q; }, get dpr() { return D; }, SHOULDER });
  return ENG;
};
})();
