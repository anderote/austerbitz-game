import * as T from 'three';
import type { Paint } from './pigment';
import { CompanyCast } from './cast';
import { displayField } from './field';
import { ground } from '../world';
import { turf } from './land';
import { distance } from './grove';
import type { FieldExercise } from './trial';
export class ExerciseView {
  private terrain: T.Mesh;
  private borders: T.Mesh;
  figures: CompanyCast;
  constructor(paint: Paint, map: number) {
    const height = (x: number, z: number) => ground(x, z, map);
    this.borders = paint.object(distance(height, true), paint.material());
    this.terrain = paint.object(turf(height), paint.material({ FIELD: 1, EXERCISE: 1 }), false);
    this.figures = new CompanyCast(paint);
  }
  hide() {
    this.borders.visible = this.terrain.visible = false;
    this.figures.begin();
    this.figures.flush();
  }
  show(b: FieldExercise, gore = true) {
    this.borders.visible = this.terrain.visible = true;
    displayField(this.figures, b, gore, b.size === 'regiment' ? 6 : 1);
  }
}
