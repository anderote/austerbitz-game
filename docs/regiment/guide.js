export { chart, tactical } from '../../src/regiment/paper.js';
export { marchTracks } from '../../src/regiment/atlas-relief';
export { hundredDays } from '../../src/regiment/hundred';
export { volumes, currentVolume } from '../../src/regiment/war-eras';
export { countryPins, paperTitleBox } from '../../src/regiment/country-pins';
export { signChapter, chapterPosts } from '../../src/regiment/destinations';
import '../../src/regiment/enamel.css';
export { mountTrace } from '../../src/regiment/march-playback';
import { atlasSurvey } from '../../src/regiment/survey';
import { drawFieldPlate } from '../../src/regiment/field-plate';
import { mountSurvey } from '../../src/regiment/survey-view';

// This runs entirely in the atlas. No WebGL, campaign state or server.
export function miniature(canvas, day, restored) {
  const source = document.createElement('canvas');
  drawFieldPlate(source, atlasSurvey(day, restored));
  canvas.width = 840;
  canvas.height = Math.round((840 * source.height) / source.width);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  source.width = source.height = 1;
}
export function inspect(host, day, restored) {
  mountSurvey(host, atlasSurvey(day, restored));
}
