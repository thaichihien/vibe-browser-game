/* The 3D battle stage. build(battle) sets up an arena; play(beat, cue) animates one beat of a turn and
   calls cue(name) at the moments the numbers, bars and sounds must land. */
import * as T from 'three';
import { createRenderer } from './renderer.js';
import { createEffects } from './effects.js';
import { createClock, arc, ease } from './clock.js';
import { BOSS_SCALE, FIGHTER_SCALE, FOV, PLACES, cameraFor } from './framing.js';
import { LOOKS, buildHuman } from './humans.js';
import { buildBoss } from './bosses.js';
import { figure, portrait } from './portraits.js';
import { build as viet } from './arenas/viet.js';
import { free, merge } from './shapes.js';
import { hash } from './textures.js';

const ARENAS = { viet };
const lerp = (a, b, k) => a + (b - a) * k;

export function createStage(canvas, { onLost = () => {} } = {}) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clock = createClock({ still: () => reduced.matches }), renderer = createRenderer(canvas), camera = new T.PerspectiveCamera(FOV, 2, 1, 70);
  const S = {
    scene: null, clock, look: renderer.look, camera, lamp: null, boss: null, team: [], ledge: 0, dark: 0,
    shake(n) { shaking = clock.still ? 0 : Math.max(shaking, n); },
    punch(k) { clock.tween(70, q => { focus = q * k; }).then(() => clock.tween(420, q => { focus = k * (1 - ease(q)); })); }
  };
  const fx = createEffects(S), point = new T.Vector3(), matrix = new T.Matrix4();
  let lineup = 'face', world, light, dust, marker, active = null, portraits = {}, figures = {}, ids = [], shaking = 0, focus = 0, dark = 0, blink = 0, water = 0, mood = '', last = 0, raf = 0, manual = false;

  function resize() {
    const r = canvas.parentElement.getBoundingClientRect(), k = r.width > 1500 ? 3 : r.width > 520 ? 2 : 1.5;
    renderer.setSize(Math.max(2, Math.ceil(r.width / k)), Math.max(2, Math.ceil(r.height / k)));
    camera.aspect = Math.max(.1, r.width / Math.max(1, r.height));
  }

  function build(battle) {
    lineup = battle.lineup;
    const P = PLACES[lineup], old = S.scene, foe = battle.units.find(u => u.side === 'foe');
    const scene = S.scene = new T.Scene();
    if (old) free(old);
    world = new T.Group();
    scene.add(world);
    light = ARENAS[battle.era](world, lineup);
    merge(world);
    scene.background = new T.Color(light.bg);
    scene.fog = new T.Fog(...light.fog);

    const sun = new T.DirectionalLight(light.sun[0], light.sun[1]);
    sun.position.set(...light.sun[2]);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 13, bottom: -9, near: 1, far: 46 });
    sun.shadow.bias = -.0015;
    sun.shadow.normalBias = .03;
    S.lamp = new T.PointLight(0xffffff, 0, 16, 1.4);
    scene.add(sun, S.lamp, new T.HemisphereLight(...light.amb));

    S.ledge = P.boss[1] - .1;
    ids = battle.units.map(u => u.id);
    portraits = {};
    figures = {};
    S.team = battle.units.filter(u => u.side === 'team').map((u, i) => {
      const g = buildHuman(LOOKS[u.id]), [x, z] = P.team[i];
      portraits[u.id] = portrait(renderer, g);
      figures[u.id] = figure(renderer, g);
      g.scale.setScalar(FIGHTER_SCALE);
      g.position.set(x, .1, z);
      g.rotation.y = lineup === 'ranks' ? 1.15 : lineup === 'ring' ? Math.atan2(P.boss[0] - x, P.boss[2] - z) * .82 : .8;
      g.userData.home = g.position.clone();
      return g;
    });
    S.boss = buildBoss(foe.id);
    portraits[foe.id] = portrait(renderer, S.boss, foe.id);
    figures[foe.id] = figure(renderer, S.boss, foe.id);
    S.boss.scale.setScalar(BOSS_SCALE);
    S.boss.position.set(...P.boss);
    S.boss.rotation.y = .12;
    S.boss.userData.home = S.boss.position.clone();
    scene.add(...S.team, S.boss);
    battle.units.forEach((u, i) => { if (!u.hp && S.team[i]) lie(S.team[i], 1); });

    dust = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: light.dust[0], depthWrite: false, fog: false }), light.dust[1]);
    dust.frustumCulled = false;
    scene.add(dust);
    marker = new T.Mesh(new T.RingGeometry(.6, .8, 36), new T.MeshBasicMaterial({ color: 0xc92f22, transparent: true, depthWrite: false, fog: false }));
    marker.rotation.x = -Math.PI / 2;
    active = null;
    scene.add(marker);
    fx.attach();
    shaking = focus = dark = blink = S.dark = 0;
    renderer.look.tint.value = renderer.look.comic.value = 0;
    mood = '';
    water = battle.rule.water || 0;
    resize();
    aim(0);
    fx.warm(() => renderer.draw(scene, camera, S.team, S.boss));
  }

  /* ---------- every frame ---------- */
  function aim(t) {
    const { pos, look } = cameraFor(lineup, camera.aspect), jolt = () => (Math.random() - .5) * shaking;
    camera.position.set(pos[0] + focus * 1.1 + Math.sin(t * .22) * .12 + jolt(), pos[1] + jolt(), pos[2] - focus * 2.4);
    camera.lookAt(look[0] + focus * S.boss.position.x * .5, look[1], look[2]);
    camera.updateProjectionMatrix();
  }

  function idle(t, dt) {
    S.team.forEach((g, i) => {
      if (g.userData.fallen) return;
      g.userData.b.scale.y = 1 + Math.sin(t * 2.1 + i * 1.3) * .008;
      g.userData.h.rotation.y = -.12 + Math.sin(t * .7 + i) * .06;
    });
    S.boss.userData.b.scale.y = 1 + Math.sin(t * 1.4) * .012;
    S.boss.userData.h.rotation.z = Math.sin(t * 1.1) * .045;
    const up = S.team[ids.indexOf(active)];
    marker.visible = !!up;
    if (up) {
      marker.position.set(up.userData.home.x, .13, up.userData.home.z);
      marker.material.opacity = .75 + Math.sin(t * 4) * .25;
    }
    const p = S.boss.position;
    if (mood === 'warn' && Math.random() < dt * 34) fx.burst(p.x, .3 + S.ledge, p.z + .6, [0xff6a4a, 0xffb05a, 0xb33a32], 1, .3, { up: 2.6, g: .6, t: 1.1, s: .1, w: 3.6, f: 2 });
    if (mood === 'stun' && Math.random() < dt * 40) {
      const a = t * 4 + Math.floor(Math.random() * 3) * 2.1;
      fx.burst(p.x - .4 + Math.cos(a) * 1.3, 4 + S.ledge + Math.sin(a) * .18, p.z + .6 + Math.sin(a) * .7, [0xffe27a, 0xfff6d8], 1, .1, { g: 0, t: .45, s: .15, w: .01, h: .01 });
    }
    const river = world.userData.water;
    if (river) {
      river.material.map.offset.x = Math.floor(t * 8) / 256;
      river.position.y = lerp(river.position.y, .045 + water * .13, .06);
      river.scale.y = lerp(river.scale.y, 1 + water * .5, .06);
    }
    for (let i = 0; i < dust.count; i++) {
      const s = light.dust[2] * (.8 + hash(i, 4) * .6), y = (((hash(i, 2) * 8 + t * light.dust[3] * (1 + hash(i, 4) * .7)) % 8) + 8) % 8;
      matrix.makeScale(s, s, s);
      matrix.setPosition(hash(i, 1) * 24 - 12 + Math.sin(t * .6 + hash(i, 4) * 6) * .5, y, hash(i, 3) * 13 - 6);
      dust.setMatrixAt(i, matrix);
    }
    dust.instanceMatrix.needsUpdate = true;
  }

  function frame(ms) {
    const from = clock.now;
    clock.advance(ms);
    const dt = (clock.now - from) / 1000, t = clock.still ? 0 : clock.now / 1000;
    shaking = Math.max(0, shaking - ms / 1000 * 1.3);
    blink = Math.max(0, blink - dt * 6);
    dark = lerp(dark, S.dark, Math.min(1, dt * 9));
    renderer.look.dark.value = dark;
    renderer.look.blink.value = blink;
    fx.update(dt);
    idle(t, dt);
    aim(t);
    renderer.draw(S.scene, camera, S.team, S.boss);
  }
  function loop(n) {
    raf = requestAnimationFrame(loop);
    const ms = Math.min(120, n - last);
    last = n;
    if (S.scene && !manual) { frame(ms); api.onFrame(); }
  }

  /* ---------- moves ---------- */
  const lie = (g, k) => { g.userData.fallen = true; g.userData.b.rotation.x = -ease(k) * 1.45; g.userData.b.position.y = ease(k) * .14; };

  function lunge(g, high) {
    const { home, b, R } = g.userData, B = S.boss.userData.home, dx = home.x - B.x, dz = home.z - B.z, far = Math.hypot(dx, dz);
    const x = B.x + dx / far * 2.5, z = B.z + Math.max(.9, dz / far * 1.9), y = .1 + S.ledge, lift = b.position.y;
    return clock.tween(230, k => {
      const e = ease(k);
      g.position.set(lerp(home.x, x, e), lerp(home.y, y, e), lerp(home.z, z, e));
      b.position.y = lift * (1 - e) + arc(k) * .55;
      b.rotation.x = .22 * e;
      R.rotation.x = -2.6 + (high ? 0 : (1 - e) * 2.2);
    }).then(() => { clock.tween(100, k => { R.rotation.x = -2.6 + k * 3.1; }); });
  }
  /** An archer stays put, turns to the boss, raises the bow and draws. `high` aims at the sky. */
  async function drawBow(g, high, ms = 240) {
    const { home, R, L, W, tilt } = g.userData, B = S.boss.userData.home, from = g.rotation.y, turn = Math.atan2(B.x - home.x, B.z + 1 - home.z) - from, lift = high ? 2 : 1.25;
    g.userData.rest = from;
    fx.play('nock', { unit: g, ms });
    await clock.tween(ms, k => {
      const e = ease(Math.min(1, k * 1.8));
      g.rotation.y = from + turn * e;
      R.rotation.x = -lift * e;
      W.rotation.x = tilt + 1.25 * e;
      L.rotation.x = -(lift + .15) * e + .5 * k * k;
    });
  }
  function lowerBow(g) {
    const { R, L, W, tilt, rest } = g.userData, r = R.rotation.x, l = L.rotation.x, w = W.rotation.x, y = g.rotation.y;
    return clock.tween(200, k => {
      const e = ease(k);
      R.rotation.x = r * (1 - e);
      L.rotation.x = l * (1 - e);
      W.rotation.x = lerp(w, tilt, e);
      g.rotation.y = lerp(y, rest, e);
    });
  }
  function goHome(g) {
    const { home, b, R } = g.userData, from = g.position.clone();
    return clock.tween(220, k => {
      const e = ease(k);
      g.position.lerpVectors(from, home, e);
      b.position.y = arc(k) * .4;
      b.rotation.x = .22 * (1 - e);
      R.rotation.x = .5 * (1 - e);
    });
  }
  function recoil() {
    const x = S.boss.userData.home.x;
    blink = clock.still ? 0 : .85;
    clock.tween(240, k => { S.boss.position.x = x + arc(k) * .28; });
  }

  const PLAYS = {
    async strike(beat, cue) {
      const { move } = beat, g = S.team[ids.indexOf(move.id)], ultimate = move.type === 'ultimate', { b, R, ranged } = g.userData, sky = ranged && move.type === 'skill';
      cue('start');
      if (ranged) {
        if (ultimate) { drawBow(g, true, 390); await fx.play('charge', { unit: g }); } else await drawBow(g, sky);
        cue('loose');
        if (sky) await fx.play('skyshot', { unit: g });
      } else if (ultimate) {
        clock.tween(390, k => { R.rotation.x = -ease(k) * 2.6; b.position.y = ease(k) * .35; });
        await fx.play('charge', { unit: g });
      } else fx.play('step', { unit: g });
      if (!ranged) await lunge(g, ultimate);
      if (!ranged || sky) cue('swing');
      if (move.type === 'skill') await fx.play(move.el);
      else {
        if (ultimate) { const cuts = fx.play(ranged ? 'volley' : 'ultimate', { unit: g }); if (!move.crit) await cuts; }
        if (move.crit) await fx.play(ranged ? 'pierce' : 'crit', { unit: g }); else if (!ultimate) { if (ranged) await fx.play('arrow', { unit: g }); else fx.play('slash'); }
      }
      recoil();
      cue('impact');
      if (beat.broke) {
        await clock.wait(120);
        fx.play('shatter');
        S.shake(.35);
        beat.rules.forEach(setRule);
        cue('break');
        clock.tween(460, k => { S.boss.rotation.z = -arc(k) * .1; });
      }
      await clock.wait(move.type === 'attack' && !move.crit ? 130 : 300);
      if (beat.kos.length) {
        cue('fall');
        fx.play('fall');
        const y = S.boss.position.y;
        clock.tween(900, k => { S.boss.position.y = y - 5 * k * k; S.boss.rotation.z = -k * .2; }).then(() => { S.boss.visible = false; });
      }
      await (ranged ? lowerBow(g) : goHome(g));
      if (beat.kos.length) await clock.wait(700);
    },
    async guard(beat, cue) {
      const g = S.team[ids.indexOf(beat.id)];
      cue('start');
      fx.play('guard');
      fx.play('heal', { unit: g });
      cue('impact');
      await clock.tween(420, k => { g.userData.L.rotation.x = -arc(k) * 1.3; g.userData.R.rotation.x = -arc(k) * .9; });
    },
    async sweep(beat, cue) {
      const B = S.boss, { home } = B.userData, big = beat.rules.some(r => r.name === 'wave');
      cue('start');
      beat.rules.forEach(setRule);
      await clock.tween(340, k => { B.position.x = home.x + ease(k) * .5; B.rotation.z = -ease(k) * .07; });
      await clock.tween(150, k => { B.position.x = home.x + .5 - 2 * k; B.rotation.z = -.07 + k * .16; });
      S.shake(.45);
      fx.play('wave', { big, wide: lineup === 'ring' });
      cue('impact');
      beat.hits.forEach(h => {
        const g = S.team[ids.indexOf(h.id)], { b } = g.userData;
        if (beat.kos.includes(h.id)) { fx.play('ko', { unit: g }); g.userData.fallen = true; clock.tween(500, k => lie(g, k)); return; }
        clock.tween(340, k => { g.position.x = g.userData.home.x - arc(k) * .4; b.rotation.x = -arc(k) * .25; });
      });
      await clock.tween(440, k => { B.position.x = home.x - 1.5 * (1 - ease(k)); B.rotation.z = .09 * (1 - ease(k)); });
      if (big) water = 0;
    },
    async wake(beat, cue) { cue('start'); await clock.wait(160); }
  };
  const setRule = r => { if (r.name === 'water' || r.name === 'wave') water = r.level + (r.name === 'wave' ? 1.5 : 0); };

  const lost = e => { e.preventDefault(); cancelAnimationFrame(raf); onLost(); };
  canvas.addEventListener('webglcontextlost', lost);
  const watch = new ResizeObserver(resize);
  watch.observe(canvas.parentElement);
  raf = requestAnimationFrame(loop);

  const api = {
    clock, build, resize, info: renderer.info, effects: fx.names,
    onFrame() {},
    get portraits() { return portraits; },
    get figures() { return figures; },
    set mood(v) { mood = v; },
    /** The fighter whose turn it is gets a red ring at their feet, like the frame of their portrait; null hides it. */
    set active(id) { active = id; },
    async play(beat, cue = () => {}) { if (PLAYS[beat.kind]) await PLAYS[beat.kind](beat, cue); },
    preview: name => fx.play(name, { unit: S.team[0], big: true }),
    /** Page position, in pixels inside the stage, of a unit at height y above its feet. */
    at(id, y) {
      const o = S.team[ids.indexOf(id)] || S.boss, w = canvas.clientWidth, h = canvas.clientHeight;
      o.getWorldPosition(point);
      point.y += y;
      point.project(camera);
      return [(point.x * .5 + .5) * w, (.5 - point.y * .5) * h];
    },
    /** Debug: stop the free-running loop and advance by hand. */
    step(ms) { manual = true; for (let t = 0; t < ms; t += 32) frame(Math.min(32, ms - t)); api.onFrame(); },
    run() { manual = false; },
    dispose() {
      cancelAnimationFrame(raf);
      watch.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      if (S.scene) free(S.scene);
      renderer.dispose();
    }
  };
  return api;
}
