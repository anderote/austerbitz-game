import { flash, period } from './poses';
// Same staged pose strip in the field, behind the menu and on the turntable.
// Frame zero is the instant of the report. The last frame returns to rest.
export const reportPhase = (tick: number) => (((tick - flash) % period) + period) % period;
export { servicePose } from './crew-motion';
