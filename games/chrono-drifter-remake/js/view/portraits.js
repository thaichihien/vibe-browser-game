/* Round portraits for the turn row, photographed from the real models with the game's own renderer. */
import * as T from 'three';

const SIZE = 72;
const SHOTS = { human: [[.9, 1.95, 2.7], [0, 1.72, 0]], kimquy: [[-6.4, 3, 5.6], [-2.15, 2.05, 1.3]] };

export function portrait(renderer, model, shot = 'human') {
  const scene = new T.Scene(), sun = new T.DirectionalLight(0xfff0dc, 1.7), camera = new T.PerspectiveCamera(20, 1, 1, 70);
  scene.background = new T.Color(0xefe2c4);
  sun.position.set(-3, 4, 5);
  scene.add(model, sun, new T.HemisphereLight(0xe8ecf4, 0x9a8a88, 1.75));
  camera.position.set(...SHOTS[shot][0]);
  camera.lookAt(...SHOTS[shot][1]);
  renderer.setSize(SIZE, SIZE);
  renderer.draw(scene, camera, [model]);
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  c.getContext('2d').drawImage(renderer.canvas, 0, 0);
  scene.remove(model);
  return c;
}
