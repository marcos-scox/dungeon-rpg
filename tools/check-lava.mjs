// Checagens de regressão do hazard de lava sem dependências externas.
// Execute com: node tools/check-lava.mjs
import assert from 'node:assert/strict';
import { damageMethods } from '../js/combat/damage.js';
import { Enemy } from '../js/combat/enemies.js';
import { SURVIVAL_CONFIG, WORLD_SEED } from '../js/world/world-data.js';
import { OpenWorld } from '../js/world/world.js';
import { WORLD_TILE } from '../js/world/world-generator.js';

const world = new OpenWorld(WORLD_SEED);
const lavaIndex = world.terrain.findIndex(tile => tile === WORLD_TILE.LAVA);
assert.notEqual(lavaIndex, -1, 'seed deve conter lava');
const lavaX = lavaIndex % world.W, lavaY = Math.floor(lavaIndex / world.W);
const lavaPx = (lavaX + 0.5) * 32, lavaPy = (lavaY + 0.5) * 32;
assert.equal(world.isLavaAt(lavaPx, lavaPy), true, 'consulta de lava deve identificar centro do tile');
assert.equal(world.walkableFor(lavaX, lavaY), false, 'lava deve ser intransitável para BFS comum');
const common = { isEnemy: true, isBoss: false, lavaImmune: false };
const fireCreature = { isEnemy: true, isBoss: false, lavaImmune: true };
const hero = { isEnemy: false };
assert.equal(world.collidesFor(common, lavaPx, lavaPy, 5), true, 'inimigo comum não pode entrar na lava');
assert.equal(world.collidesFor(fireCreature, lavaPx, lavaPy, 5), false, 'criatura ígnea atravessa a lava');
assert.equal(world.collidesFor(hero, lavaPx, lavaPy, 5), false, 'herói pode atravessar a lava e receber dano');

function makeGame({ maxHp = 100, hp = maxHp, onLava = true } = {}) {
  const game = {
    state: 'play',
    dungeon: { isOpenWorld: true, isLavaAt: () => onLava },
    player: { hp, maxHp, armor: 9999, iframes: 5, dead: false, lastHit: 1, hurtT: 0, st: { burn: 0, burnFeedback: 0, burnTextDamage: 0, burnSound: 0, burnParticles: 0 } },
    texts: [], sounds: [], particles: [],
    addText(...args) { this.texts.push(args); },
    particle(...args) { this.particles.push(args); },
    sound: { play: name => game.sounds.push(name) },
    shake() {}, blood() {},
    input: { releaseAll() {} },
    ui: { bossBar() {} },
    stats: { deaths: 0 },
  };
  return Object.assign(game, damageMethods);
}

const game = makeGame();
const dt = 0.1;
for (let i = 0; i < 10; i++) game.tickPlayerLavaBurning(dt);
assert.ok(Math.abs(game.player.hp - 95) < 1e-8, 'hazard deve causar 5% de maxHP em 1 segundo, ignorando armadura e i-frames');
assert.equal(game.player.st.burn, SURVIVAL_CONFIG.lavaBurnSeconds, 'contato deve manter a duração configurada da queimadura');
assert.ok(game.texts.length > 0, 'dano ambiental deve gerar texto flutuante');
assert.ok(game.sounds.includes('lava'), 'dano ambiental deve tocar feedback sonoro de lava');
assert.ok(game.particles.length > 0, 'queimadura deve gerar partículas de brasa');

game.dungeon.isLavaAt = () => false;
for (let i = 0; i < 20; i++) game.tickPlayerLavaBurning(dt);
assert.equal(game.player.st.burn, 0, 'queimadura termina após 2 s fora da lava');
assert.ok(Math.abs(game.player.hp - 85) < 1e-8, 'dano residual deve durar exatamente os 2 s configurados');
const hpAfterBurn = game.player.hp;
for (let i = 0; i < 5; i++) game.tickPlayerLavaBurning(dt);
assert.equal(game.player.hp, hpAfterBurn, 'não deve haver dano depois de expirar a queimadura');

const fatal = makeGame({ maxHp: 100, hp: 4 });
fatal.playerDie = damageMethods.playerDie;
fatal.tickPlayerLavaBurning(1);
assert.equal(fatal.player.dead, true, 'ficar na lava deve poder matar o herói');
assert.equal(fatal.killedBy, 'a lava', 'a tela de resultado deve identificar a lava como causa');

function tickEnemyAtLava(lavaImmune) {
  const enemyGame = { dungeon: { isOpenWorld: true, isLavaAt: () => true }, addText() {}, particle() {}, killEnemy(enemy) { enemy.dead = true; } };
  const enemy = Object.assign(Object.create(Enemy.prototype), {
    g: enemyGame, x: lavaPx, y: lavaPy, maxHp: 100, hp: 100, dead: false, isBoss: false,
    isGuardian: false, lavaImmune, anim: 0, moving: false,
    st: { burn: 0, burnDps: 0, burnTick: 0, stun: 0, freeze: 0, slow: 0, mark: 0 },
    flash: 0, alertFx: 0, swingFx: 0, kb: { x: 0, y: 0 },
  });
  enemy.tickStatus(1);
  return enemy;
}
assert.ok(Math.abs(tickEnemyAtLava(false).hp - 95) < 1e-8, 'inimigo comum toma dano de lava percentual');
assert.equal(tickEnemyAtLava(true).hp, 100, 'criatura de fogo é imune ao hazard');

console.log(`Tudo certo: lava causa ${SURVIVAL_CONFIG.lavaDamagePctPerSecond * 100}% de maxHP/s, mantém queimadura por ${SURVIVAL_CONFIG.lavaBurnSeconds}s, pode matar o herói, afeta inimigos comuns e não fere os ígneos.`);
