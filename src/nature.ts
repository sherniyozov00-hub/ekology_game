// Tabiat suratlari: barg, po'stloq, o't va tuproq (tools/nature.py tayyorlaydi). O'yin ochilishida bir marta yuklanadi.
const FILES = import.meta.glob('./nature/*.webp', { eager: true, import: 'default', query: '?inline' }) as Record<string, string>;
export const NAT: Record<string, HTMLImageElement> = {};
export const natureReady = () => Promise.all(Object.entries(FILES).map(async ([k, src]) => { const im = new Image(); im.src = src; await im.decode(); NAT[k.slice(9, -5)] = im; }));
