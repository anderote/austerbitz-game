import { soundTakes } from './sound-takes';

self.onmessage = ({ data }: MessageEvent<boolean>) => {
  for (const take of soundTakes(data)) self.postMessage(take, { transfer: [take.data.buffer] });
  self.postMessage(null);
};
