// Garante que toda criatura e todo Guardião da Sobrevivência têm sprite, poderes e padrões implementados.
// Um sprite ausente congelava o jogo quando o monstro aparecia na tela. Execute com: node tools/check-survival-sprites.mjs
import assert from 'node:assert/strict';
import { REALM_KITS, realmPowerMethods } from '../js/combat/realm-powers.js';
import { Enemy } from '../js/combat/enemies.js';
import { SPR } from '../js/render/enemy-sprites.js';
import { SURVIVAL_SPRITES, survivalMethods } from '../js/world/survival.js';

// contexto 2D falso: aceita qualquer chamada e recusa números inválidos e raios negativos, como o navegador
const ctx = new Proxy({}, {
  get: (o, k) => (k in o ? o[k] : (...a) => {
    for (const v of a) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${String(k)} recebeu ${v}`);
    if (k === 'arc') assert.ok(a[2] >= 0, 'arc com raio negativo'); if (k === 'ellipse') assert.ok(a[2] >= 0 && a[3] >= 0, 'ellipse com raio negativo');
    return { addColorStop() {} };
  }),
  set: (o, k, v) => { o[k] = v; return true; },
});
ctx.globalAlpha = 1;

assert.equal(new Set(SURVIVAL_SPRITES).size, 20, 'esperados 16 monstros e 4 Guardiões distintos');
for (const id of SURVIVAL_SPRITES) {
  assert.equal(typeof SPR[id], 'function', `sprite ausente: ${id}`);
  for (const state of [{}, { moving: true, face: -1 }, { cast: {} }, { windT: 0.3, windMax: 0.5 }]) for (let t = 0; t < 6; t += 0.13) SPR[id](ctx, { face: 1, windT: 0, anim: t, scale: 1, def: { h: 24 }, ...state }, t);
}
for (const [realm, kit] of Object.entries(REALM_KITS)) for (const [id] of kit.powers) assert.equal(typeof realmPowerMethods['pw_' + id], 'function', `${realm}: poder sem código: ${id}`);
for (const m of ['spawnMiniGolem', 'spawnRealmMinion', 'splitGolem', 'applyRealmKit']) assert.equal(typeof survivalMethods[m], 'function', `método ausente: ${m}`);
assert.equal(typeof Enemy.prototype.kitUpdate, 'function', 'poderes dos reinos não instalados em Enemy');
console.log(`Tudo certo: ${SURVIVAL_SPRITES.length} sprites desenhados em todos os estados; poderes e lacaios implementados.`);
