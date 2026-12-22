/**
 * Estado inicial de um personagem: progresso, estatísticas, semente do mundo e registro de descobertas de um andar.
 */
import { defaultUltimateProgress } from '../skills/ultimates.js';

export const defaultProgress = () => ({ unlocked: 0, bosses: [false, false, false, false, false], endlessBest: 0, victory: false, survival: { bestScore: 0, bestTime: 0, bestKills: 0, bestWave: 0, runs: 0 }, ultimates: defaultUltimateProgress() });

export const defaultStats = () => ({ kills: 0, deaths: 0, chests: 0, bosses: 0, gold: 0, time: 0, elites: 0, secrets: 0, runes: 0, runeGold: 0 });

export const newWorldSeed = () => (Math.random() * 4294967296) >>> 0;

export const newDisc = () => ({ explored: null, doors: [], chests: [], chestsSeen: [], secrets: [], rooms: [], pois: [], boss: false, visits: 0, first: Date.now(), last: Date.now(), pct: 0 });
