import { lengths, foleyRate, renderFoley, type Foley } from './field-foley';
import { sampleRate, samples, takes, type Cue } from './field-samples';

export type Take = { key: Cue | Foley; rate: number; index: number; data: Float32Array };

export function* soundTakes(atmosphere: boolean): Generator<Take> {
  // Make the first shot, footstep and bell ready before filling in variants.
  const keys = Object.keys(takes) as Cue[];
  const make = (key: Cue, index: number) => ({ key, rate: sampleRate, index, data: samples(key, index) });
  for (const key of keys) yield make(key, 0);
  if (atmosphere)
    for (const key of Object.keys(lengths) as Foley[])
      yield { key, rate: foleyRate, index: 0, data: renderFoley(key) };
  for (const key of keys) for (let i = 1; i < takes[key].count; i++) yield make(key, i);
}
