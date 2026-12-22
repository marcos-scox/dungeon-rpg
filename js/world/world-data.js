/* Dados estáveis do mundo aberto e números ajustáveis do modo. */
export const WORLD_SEED = 0xC0A5EED;
export const WORLD_LAYOUT_VERSION = 2;
export const SURVIVAL_CONFIG = {
  width: 384,
  height: 384,
  chunkSize: 16,
  flowWindow: 72,
  visionTiles: 18,
  minimapViewTiles: 56,
  // Covis fixos: espaçamento da grade, filtros de segurança e ativação.
  campSpacing: 16,
  campMinGap: 11,
  campSafeRadius: 20,
  campShrineClearance: 7,
  campRadius: 3,
  campSizeMin: 2,
  campSizeMax: 5,
  campActivateTiles: 13,
  campActivatePath: 22,
  campMinPlayerTiles: 5,
  campDespawnTiles: 30,
  campRespawnSeconds: 30,
  campTickSeconds: 0.2,
  maxEnemies: 30,
  dangerPerMinute: 0.3,
  eliteChanceBase: 0.03,
  eliteChancePerMinute: 0.02,
  eliteChanceMax: 0.25,
  lavaDamagePctPerSecond: 0.05,
  lavaBurnSeconds: 2,
  dangerBase: 1,
  dangerPerHeroLevel: 0.55,
  dangerPerRealm: 1.25,
  scorePerKill: 25,
  scorePerRealmDanger: 0.5,
  lootPerRealmDanger: 0.2,
};

export function survivalRealmMultiplier(realmDanger) {
  return 1 + Math.max(0, Number(realmDanger) || 0) * SURVIVAL_CONFIG.scorePerRealmDanger;
}

export const REALMS = {
  crossroads: { id: 'crossroads', name: 'Encruzilhada dos Exilados', danger: 0, light: '218,190,155', ground: '#5a4d48', accent: '#d8b57b', desc: 'A praça segura onde quatro estradas se encontram.' },
  air: { id: 'air', name: 'Altavento', danger: 1, light: '220,238,255', ground: '#9db5c4', accent: '#c8f0ff', desc: 'Ilhas flutuantes, cristais e pontes de luz.' },
  water: { id: 'water', name: 'Maréluz', danger: 2, light: '120,220,218', ground: '#3a756f', accent: '#a9fff0', desc: 'Rios, lagos, cachoeiras e estátuas cobertas de musgo.' },
  earth: { id: 'earth', name: 'Velhapedra', danger: 3, light: '194,165,116', ground: '#77624a', accent: '#e1bd7d', desc: 'Ruínas antigas, poeira e estátuas quebradas.' },
  fire: { id: 'fire', name: 'Ignara', danger: 4, light: '255,105,54', ground: '#5d302b', accent: '#ffb65c', desc: 'Basalto, crateras e rios de lava que queimam quem os atravessa.' },
};

export const REALM_ORDER = ['crossroads', 'air', 'water', 'earth', 'fire'];

export const SANCTUARY_TILES = {
  crossroads: { x: 192, y: 192 },
  air: { x: 192, y: 64 },
  water: { x: 64, y: 192 },
  earth: { x: 320, y: 192 },
  fire: { x: 192, y: 320 },
};
