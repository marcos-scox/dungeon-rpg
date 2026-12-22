// Verifica o contrato persistido do mapa da Sobrevivência (sem navegador/IndexedDB).
import assert from 'node:assert/strict';
import { packBits } from '../js/core/encoding.js';
import { OpenWorld } from '../js/world/world.js';
import { WORLD_LAYOUT_VERSION, WORLD_SEED } from '../js/world/world-data.js';
import { validSurvivalEntry } from '../js/persistence/validation.js';
import { buildExportFile, parseSaveFile } from '../js/persistence/save-file.js';

const fail = (condition, message) => assert.ok(condition, message);
const world = new OpenWorld(WORLD_SEED);
const startTx = Math.floor(world.start.x / 32), startTy = Math.floor(world.start.y / 32);
world.computeFOV(world.start.x, world.start.y);
world.savedExplored.set(world.explored);
world.landmarkState.add('cartographer-01');
const savedBits = new Uint8Array(world.savedExplored);
const persisted = world.savedExplorationEntry();

// Uma visita posterior à área não altera a cópia salva até o próximo Marco.
world.computeFOV((startTx + 32) * 32, (startTy + 16) * 32);
const provisionalIndex = world.exploredTiles.find(i => world.explored[i] && !world.savedExplored[i]);
fail(provisionalIndex != null, 'não foi criada uma área provisória para o teste');
const restored = new OpenWorld(WORLD_SEED);
fail(restored.loadSavedExploration(persisted), 'mapa salvo compatível não foi carregado');
assert.deepEqual(restored.savedExplored, savedBits, 'a máscara persistida mudou ao recarregar');
assert.equal(restored.explored[provisionalIndex], 0, 'a exploração posterior ao Marco não deve sobreviver ao reload');
assert.ok(restored.landmarkState.has('cartographer-01'), 'IDs de Marcos não foram restaurados');

// Estrutura antiga mas válida é aceita pelo importador; a reconciliação do runtime decide se o layout ainda serve.
const oldLayoutEntry = { ...persisted, layoutVersion: Math.max(1, WORLD_LAYOUT_VERSION - 1) };
fail(validSurvivalEntry(oldLayoutEntry), 'entry bem formada de versão anterior foi rejeitada');
assert.equal(new OpenWorld(WORLD_SEED).loadSavedExploration(oldLayoutEntry), false, 'layout antigo deve disparar reset controlado no runtime');
assert.equal(new OpenWorld((WORLD_SEED + 1) >>> 0).loadSavedExploration(persisted), false, 'seed divergente deve ser rejeitada pelo runtime');
assert.equal(validSurvivalEntry({ ...persisted, packBits: 'not base64' }), null, 'máscara corrompida foi aceita');
assert.equal(validSurvivalEntry({ ...persisted, landmarks: Array(65).fill('x') }), null, 'quantidade excessiva de Marcos foi aceita');

// Um arquivo exportado mantém a entrada de atlas; saves antigos sem progress.survival recebem valor padrão.
const snapshot = {
  meta: { formatVersion: 5, gameVersion: '1.4.0', slot: 'hero-001', createdAt: 1, savedAt: 2, saveCount: 1 },
  character: { id: 'hero-001', name: 'Teste', race: 'viking', cls: 'warrior', createdAt: 1, level: 1, xp: 0, points: 0, gold: 40, hp: 140, mp: 40, base: { str: 8, def: 7, int: 2, agi: 4 }, skills: { cooldowns: [0, 0, 0, 0] }, buffs: { fury: 0 } },
  inventory: { bag: [], equip: {} },
  progress: { unlocked: 0, bosses: [false, false, false, false, false], endlessBest: 0, victory: false, quests: {}, stats: {} },
  world: { run: null, location: { area: 'camp' }, exploration: null, worldSeed: WORLD_SEED },
  achievements: { unlocked: [] },
  settings: { sfx: true, music: true },
  atlas: { floors: { 'survival:world': persisted } },
};
const file = buildExportFile(snapshot);
const parsed = parseSaveFile(JSON.stringify(file));
fail(parsed.ok, `round-trip de export/import falhou: ${(parsed.errors || []).join('; ')}`);
assert.deepEqual(parsed.data.atlas.floors['survival:world'], validSurvivalEntry(persisted), 'export/import alterou mapa ou Marcos');
assert.equal(parsed.data.progress.survival.bestScore, 0, 'save antigo sem progress.survival não recebeu default');

console.log(`Mapa: ${savedBits.reduce((n, bit) => n + bit, 0)} tiles persistidos; área provisória descartada no reload; versão/seed e corrupção conferidas; export/import preserva atlas e compatibilidade de progresso antigo.`);
