import { formatHour } from "./utils.js";

export const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
export const TIMES = Array.from({length: 11}, (_, i) => ({ start: 11 + i, end: 12 + i, label: `${formatHour(11+i)}–${formatHour(12+i)}` }));
export const STORAGE_KEY = 'ddaSchedulerData';
export const CURRENT_VERSION = 2;
export const COLORS = [
  ['#efedff','#5749b3','#8b7cf6'], ['#fff2cf','#765600','#e5b53d'],
  ['#e1f4eb','#176b4d','#48a77e'], ['#e2edff','#315b99','#6d9de3'],
  ['#ffe8e7','#9b4545','#df8580'], ['#f4e7f5','#814a87','#b77cbd']
];
