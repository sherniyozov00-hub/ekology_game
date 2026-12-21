// Balans raqamlari shu yerda. O'yinni sozlash uchun boshqa faylga tegish shart emas.
import type { Land, Tile } from './engine';

export const CFG = {
  size: 8,
  happiness: 100,
  discards: 3,

  river: { water: 3, perMountain: 0.15, maxMountainBonus: 0.9, perDesert: -0.5 },
  forest: { shield: 2, perRiver: 0.5, perForest: 0.25, perDesert: -0.5 },
  wind: { energy: 6, good: 1.5, bad: -1.5 },
  solar: { energy: 6, good: 2, bad: -2 },

  // Nasos: 1 energiya necha suv beradi; daryo tarmog'i uzunroq bo'lsa samarasi oshadi.
  pump: { rate: 0.5, perRiver: 0.04 },

  drought: { perDesert: 3.5, damage: 1 },

  // Bo'ron kuchi = maydon kataklari × modifier, ustunlarga teng bo'linadi.
  storm: { modifier: 1.6, forestAbsorb: 4, energyRate: 0.8, damage: 1 },

  smog: { perBuilding: 5, perEnergy: 0.35, cleanRate: 1.2, damage: 1 },
  output: { city: 40, factory: 12, perNeighbour: 0.1 },
  eco: { hold: 20, perSurplus: 2, perHappiness: 2 },
};

export interface Region {
  id: string;
  name: string;
  note: string;
  figures: number;
  weights: Record<Land, number>;
  buildings: Partial<Record<Tile, number>>;
  droughtMod: number;
  stormMod: number;
}

export const REGIONS: Region[] = [
  {
    id: 'chimyon', name: 'Chimyon', note: "Tog' ko'p, suv mo'l. Boshlash uchun qulay.",
    figures: 12,
    weights: { river: 24, forest: 28, mountain: 22, steppe: 18, desert: 8 },
    buildings: { wind: 2, solar: 2, pump: 1, canal: 1, city: 2, factory: 1 },
    droughtMod: 1, stormMod: 0.8,
  },
  {
    id: 'mirzachol', name: "Mirzacho'l", note: "Dasht keng, tog' kam. Bo'ron kuchliroq.",
    figures: 12,
    weights: { river: 22, forest: 24, mountain: 12, steppe: 26, desert: 16 },
    buildings: { wind: 2, solar: 2, pump: 1, canal: 1, city: 2, factory: 2 },
    droughtMod: 1, stormMod: 1,
  },
  {
    id: 'orol', name: "Orolbo'yi", note: "Suv oz, cho'l katta. Eng qiyin hudud.",
    figures: 12,
    weights: { river: 18, forest: 22, mountain: 10, steppe: 22, desert: 28 },
    buildings: { wind: 2, solar: 3, pump: 2, canal: 1, city: 2, factory: 1 },
    droughtMod: 1.15, stormMod: 1.15,
  },
];
