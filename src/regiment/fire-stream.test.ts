import { expect, it } from 'vitest';
import { Scene, Mesh, InstancedBufferGeometry } from 'three';
import { FireStream } from './fire-stream';

it('keeps early and late fires in the same draw through buffer growth and reuse', () => {
  const scene = new Scene();
  const stream = new FireStream(scene);
  const mesh = scene.children[0] as Mesh<InstancedBufferGeometry>;
  stream.begin(.4, .02);
  for (let i = 0; i < 257; i++) stream.emit(i, 1, 3, 1, i + .5, .75);
  stream.flush();
  expect(scene.children).toHaveLength(1);
  expect(mesh.geometry.instanceCount).toBe(257);
  for (const i of [0, 12, 63, 64, 256]) {
    expect(mesh.geometry.getAttribute('source').getX(i)).toBe(i);
    expect(mesh.geometry.getAttribute('state').getX(i)).toBe(i + .5);
  }
  stream.begin(.4, .02);
  stream.emit(1, 2, 3, 1, 1, 0);
  stream.flush();
  expect(mesh.visible).toBe(false);
  stream.begin(.4, .02);
  stream.emit(5, 2, 3, 1, 1, 1);
  stream.flush();
  expect(mesh.visible).toBe(true);
  expect(mesh.geometry.instanceCount).toBe(1);
  expect(mesh.geometry.getAttribute('source').getX(0)).toBe(5);
});
