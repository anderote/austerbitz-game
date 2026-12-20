import type { Campaign } from './regiment';
export type CampLink = {
  slot: string;
  current?: Campaign;
  backup?: Campaign;
  save: (c: Campaign) => void;
  ready: (c: Campaign, advance?: boolean) => void;
  choose: (hash: string) => void;
  prepare?: () => void;
};
declare global {
  interface Window {
    regimentCamp?: CampLink;
  }
}
export const lanCamp =
  import.meta.env.VITE_LAN_CAMPAIGN === 'true' && window.parent !== window
    ? window.parent.regimentCamp
    : undefined;
