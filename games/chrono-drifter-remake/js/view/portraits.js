/* Round portraits for the turn row and full-length figures for the profile window, photographed from the real models with the game's own renderer. */
import * as T from 'three';

const SHOTS = { human: [[.9, 1.95, 2.7], [0, 1.72, 0]], kimquy: [[-6.4, 3, 5.6], [-2.15, 2.05, 1.3]] };
const FIGURES = { human: [[2.4, 1.65, 7.2], [0, 1.24, 0]], kimquy: [[-6.4, 4.6, 14.2], [-.3, 1.75, 0]] };

export const portrait = (renderer, model, shot = 'human') => photograph(renderer, model, SHOTS[shot], 72);
export const figure = (renderer, model, shot = 'human') => photograph(renderer, model, FIGURES[shot], 176);

function photograph(renderer, model, [from, to], size) {
  const scene = new T.Scene(), sun = new T.DirectionalLight(0xfff0dc, 1.7), camera = new T.PerspectiveCamera(20, 1, 1, 70);
  scene.background = new T.Color(0xefe2c4);
  sun.position.set(-3, 4, 5);
  scene.add(model, sun, new T.HemisphereLight(0xe8ecf4, 0x9a8a88, 1.75));
  camera.position.set(...from);
  camera.lookAt(...to);
  renderer.setSize(size, size);
  renderer.draw(scene, camera, [model]);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  c.getContext('2d').drawImage(renderer.canvas, 0, 0);
  scene.remove(model);
  return c;
}
