/* Draws a scene at low resolution, then a full-screen pass adds outlines in each object's own colour,
   and the full-screen looks of heavy hits (comic frame, darkening, tinting and blinking the boss). */
import * as T from 'three';

const FRAGMENT = `
uniform sampler2D colour, depth, mask;
uniform vec2 size, centre;
uniform float dark, blink, comic, seed, tint;
uniform vec3 comicA, comicB, comicC, tintColour;
varying vec2 v;

float distanceAt(vec2 p) { float x = texture2D(depth, (p + .5) / size).r; return 70. / (70. - x * 69.); }
float isUnit(vec2 p) { return texture2D(mask, (p + .5) / size).r; }

void main() {
  vec2 p = floor(v * size);
  vec3 q = texture2D(colour, (p + .5) / size).rgb;
  float e = distanceAt(p), unit = isUnit(p), step_ = 0., rim = 0.;
  vec2 k[4];
  k[0] = vec2(1, 0); k[1] = vec2(-1, 0); k[2] = vec2(0, 1); k[3] = vec2(0, -1);
  for (int i = 0; i < 4; i++) {
    step_ = max(step_, distanceAt(p + k[i]) - e);
    if (unit > .5 && isUnit(p + k[i]) < .5) rim = 1.;
  }
  float light = dot(q, vec3(.3, .59, .11));
  q = mix(vec3(light), q, 1.08);
  if (rim > .5 && step_ > .12) q = q * q * vec3(.30, .26, .34);
  else if (unit > .5 && step_ > .11) q *= vec3(.56, .52, .62);
  else if (unit < .5 && step_ > .35 && e < 17.) q *= vec3(.62, .62, .70);
  if (unit < .5) q *= 1. - dark * (1. - smoothstep(.72, .95, light)) * .62;
  if (texture2D(mask, (p + .5) / size).g > .5) {
    q = mix(q, tintColour * (.35 + light * 1.25), tint);
    q = mix(q, vec3(1.), blink);
  }
  if (comic > .5) {
    vec2 w = p - centre * size;
    float n = fract(sin(floor(atan(w.y, w.x) * 24.) * 12.9 + seed) * 43758.5), away = length(w) / size.y;
    q = mix(comicA, comicB, step(.5, n) * step(.16 + n * .32, away));
    if (unit > .5) q = (step_ > .11 || rim > .5) ? comicB : comicC;
  }
  gl_FragColor = vec4(floor(q * 30. + .5) / 30., 1.);
}`;

export function createRenderer(canvas) {
  T.ColorManagement.enabled = false;
  const gl = new T.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  gl.outputColorSpace = T.LinearSRGBColorSpace;
  gl.setPixelRatio(1);
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;

  const near = { minFilter: T.NearestFilter, magFilter: T.NearestFilter };
  const picture = new T.WebGLRenderTarget(2, 2, { ...near, depthTexture: new T.DepthTexture(2, 2) }), mask = new T.WebGLRenderTarget(2, 2, near);
  const val = value => ({ value }), look = {
    colour: val(picture.texture), depth: val(picture.depthTexture), mask: val(mask.texture), size: val(new T.Vector2(2, 2)), centre: val(new T.Vector2(.7, .5)),
    dark: val(0), blink: val(0), comic: val(0), seed: val(0), tint: val(0),
    comicA: val(new T.Color()), comicB: val(new T.Color()), comicC: val(new T.Color()), tintColour: val(new T.Color())
  };
  const post = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: look, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FRAGMENT });
  const quad = new T.Scene(), flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.add(new T.Mesh(new T.PlaneGeometry(2, 2), post));
  const paintFlat = new T.MeshBasicMaterial();

  /** Fighters go red into the mask and the boss yellow, so the final pass can tell them from scenery. */
  function drawMask(scene, camera, team, boss) {
    const { background, fog } = scene, hidden = [], bossShown = boss?.visible;
    const show = (list, on) => list.forEach(o => { if (on || o.visible) { o.visible = on; if (!on) hidden.push(o); } });
    scene.background = scene.fog = null;
    scene.overrideMaterial = paintFlat;
    show(scene.children.filter(o => !o.isLight && !team.includes(o) && o !== boss), false);
    gl.shadowMap.autoUpdate = false;
    gl.setRenderTarget(mask);
    gl.setClearColor(0, 1);
    gl.clear();
    paintFlat.color.set(0xff0000);
    if (boss) boss.visible = false;
    gl.render(scene, camera);
    if (bossShown) {
      boss.visible = true;
      show(team, false);
      paintFlat.color.set(0xffff00);
      gl.autoClear = false;
      gl.render(scene, camera);
      gl.autoClear = true;
    }
    hidden.forEach(o => { o.visible = true; });
    gl.shadowMap.autoUpdate = true;
    Object.assign(scene, { overrideMaterial: null, background, fog });
  }

  return {
    look, info: gl.info, canvas,
    setSize(w, h) {
      gl.setSize(w, h, false);
      picture.setSize(w, h);
      mask.setSize(w, h);
      look.size.value.set(w, h);
    },
    draw(scene, camera, team = [], boss = null) {
      gl.setRenderTarget(picture);
      gl.render(scene, camera);
      drawMask(scene, camera, team, boss);
      gl.setRenderTarget(null);
      gl.render(quad, flatCam);
    },
    dispose() { picture.dispose(); mask.dispose(); post.dispose(); gl.dispose(); }
  };
}
