/**
 * Tamanho do tile e tipos de terreno da masmorra.
 */
export const TS = 32;                  // tamanho do tile em pixels de mundo

// SECRET = parede rachada que esconde uma passagem secreta (vira piso quando descoberta)
export const TILE = { WALL: 0, FLOOR: 1, DOOR: 2, OPEN: 3, SECRET: 4 };

export const isWallTile = t => t === TILE.WALL || t === TILE.SECRET;

export const LAYOUT_VERSION = 1;
