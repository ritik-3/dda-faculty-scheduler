import { formatHour } from "./utils.js";

export const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
export const TIMES = Array.from({length: 11}, (_, i) => ({ start: 11 + i, end: 12 + i, label: `${formatHour(11+i)}–${formatHour(12+i)}` }));
export const STORAGE_KEY = 'ddaSchedulerData';
export const CURRENT_VERSION = 2;
export const COLORS = [
  ['#292344','#c6baff','#9b83ff'], ['#3b301b','#ffdb83','#f2b83f'],
  ['#18372d','#83e8bb','#43d69a'], ['#1d304c','#9bc4ff','#65a5ff'],
  ['#3d252d','#ffadb1','#ff7f91'], ['#38263e','#e8b2f0','#d18be0']
];
