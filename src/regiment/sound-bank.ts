import Studio from './sound-studio.worker?worker&inline';
import { soundTakes, type Take } from './sound-takes';

export type Bank = Partial<Record<Take['key'], AudioBuffer[]>>;

export function buildBank(ctx: AudioContext, atmosphere: boolean) {
  const bank: Bank = {};
  function install({ key, data, index, rate }: Take) {
    const entries = (bank[key] ??= []);
    if (entries[index]) return;
    const clip = ctx.createBuffer(1, data.length, rate);
    clip.getChannelData(0).set(data);
    entries[index] = clip;
  }
  // Some file viewers disallow blob workers. Keep those playable too.
  function fallback() {
    const sequence = soundTakes(atmosphere);
    function next() {
      if (ctx.state === 'closed') return;
      const item = sequence.next();
      if (item.done) return;
      install(item.value);
      setTimeout(next, 8);
    }
    setTimeout(next, 0);
  }
  let worker: Worker | undefined;
  try {
    worker = new Studio();
    worker.onmessage = ({ data }: MessageEvent<Take | null>) => {
      if (ctx.state === 'closed' || !data) worker?.terminate();
      else install(data);
    };
    worker.onerror = (error) => {
      error.preventDefault();
      worker?.terminate();
      fallback();
    };
    worker.postMessage(atmosphere);
  } catch {
    worker?.terminate();
    fallback();
  }
  return bank;
}
