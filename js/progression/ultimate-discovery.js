/**
 * Descoberta das Ultimates nas masmorras: relíquias, pergaminhos secretos, fragmentos, provações e recompensas do Abismo.
 */
import { Enemy } from '../combat/enemies.js';
import { chance, dist, pick } from '../core/utils.js';
import { floorSeed } from '../dungeon/dungeon.js';
import { DUNGEONS } from '../dungeon/dungeons.js';
import { TS } from '../dungeon/tiles.js';
import { FRAGMENTS_NEEDED, TRIAL_WAVES, ULTIMATES, ULTIMATE_SOURCES, ultimateAllowedIn, ultimatesOf } from '../skills/ultimates.js';

const FRAGMENT_CHANCE = 0.3, FRAGMENT_PITY = 4;   // no máximo 4 Campeões seguidos sem fragmento

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const ultimateDiscoveryMethods = {
  // a busca só começa depois que os cinco chefes das masmorras principais foram derrotados
  ultimatesAwake() { return this.progress.bosses.every(Boolean); },
  ultimateFound(id) { return this.progress.ultimates.found.some(u => u.id === id); },
  // Ultimate da classe do herói ligada a uma forma de descoberta e ainda não encontrada
  pendingUltimate(source) { return ultimatesOf(this.player.cls).find(id => ULTIMATES[id].source === source && !this.ultimateFound(id)) || null; },
  // a relíquia fica sempre no mesmo lugar para cada personagem (sai da semente do mundo)
  relicPlace() { const h = floorSeed(this.worldSeed, 77, 7); return { dungeon: h % 5, floor: 1 + (h >>> 8) % 3 }; },
  ultimateHint(id) { return ULTIMATE_SOURCES[ULTIMATES[id].source].hint({ relicDungeon: DUNGEONS[this.relicPlace().dungeon].name, fragments: this.progress.ultimates.fragments }); },
  grantUltimate(id, via) {
    const U = ULTIMATES[id], p = this.player;
    if (!U || U.cls !== p.cls || this.ultimateFound(id)) return false;
    this.progress.ultimates.found.push({ id, at: Date.now(), via });
    const first = !p.ultimate; if (first) p.ultimate = id;
    this.sound.play('relic'); this.shake(8);
    if (this.state === 'play') {
      this.effects.push({ type: 'pillar', x: p.x, y: p.y, r: 50, t: 1.4, max: 1.4, color: '#ffd24a', light: 1 }, { type: 'glyph', x: p.x, y: p.y + 6, r: 80, t: 1.4, max: 1.4, color: '#ffd24a', light: 1 });
      this.ui.banner('Ultimate descoberta', U.name);
    }
    this.toast(first ? `★ ${U.name} equipada no espaço 4.` : `★ ${U.name} descoberta. Troque a Ultimate em Personagem → Habilidades.`, 'boss');
    this.ui.refreshSkills(); this.save('ultimate', true);
    return true;
  },
  equipUltimate(id) {
    const p = this.player; if (!p || !ULTIMATES[id] || ULTIMATES[id].cls !== p.cls || !this.ultimateFound(id)) return false;
    p.ultimate = id;   // a recarga do espaço 4 continua a mesma: trocar não zera o tempo de espera
    this.sound.play('equip'); this.ui.refreshSkills(); this.save('ultimate', true); return true;
  },
  announceUltimates() {
    const U = this.progress.ultimates; if (U.announced || !this.ultimatesAwake()) return;
    U.announced = true; this.toast('As masmorras despertaram: agora escondem Ultimates da sua classe. Veja as pistas em Personagem → Habilidades.', 'boss');
  },
  // ---------------------------------------------------------------- objetos no andar (criados a cada visita, sem mudar o mapa salvo)
  placeRelics() {
    const D = this.dungeon, run = this.run; D.relics = []; this.trial = null;
    if (!run || !ultimateAllowedIn(this.mode) || !this.ultimatesAwake()) return;
    this.announceUltimates();
    const put = (kind, room) => { const s = this.freeTileIn(room); if (s) D.relics.push({ kind, x: s.x, y: s.y, tx: s.tx, ty: s.ty }); };
    const spot = this.relicPlace();
    if (this.pendingUltimate('relic') && spot.dungeon === run.dungeon && spot.floor === run.floor) {
      const far = D.rooms.filter(r => !r.boss && r !== D.startRoom).sort((a, b) => dist(b.cx, b.cy, D.startRoom.cx, D.startRoom.cy) - dist(a.cx, a.cy, D.startRoom.cx, D.startRoom.cy));
      if (far.length) put('relic', far[0]);
    }
    if (this.pendingUltimate('secret') && D.secrets.length) put('scroll', D.secrets[0].room);
    if (this.pendingUltimate('trial') && D.bossRoom && !DUNGEONS[run.dungeon].endless && !(this.boss && !this.boss.dead)) put('seal', D.bossRoom);
  },
  freeTileIn(room) {
    const D = this.dungeon, cx = room.x + room.w / 2, cy = room.y + room.h / 2, taken = D.chests.concat(D.stairs || [], D.portal ? { x: D.portal.x, y: D.portal.y } : [], D.start, this.npcs || []);
    let best = null, bd = 1e9;
    for (let ty = room.y; ty < room.y + room.h; ty++) for (let tx = room.x; tx < room.x + room.w; tx++) {
      const x = (tx + 0.5) * TS, y = (ty + 0.5) * TS;
      if (D.collides(x, y, 13) || taken.some(o => dist(o.x, o.y, x, y) < TS * 1.6)) continue;
      const d = dist(tx + 0.5, ty + 0.5, cx, cy); if (d < bd) { bd = d; best = { x, y, tx, ty }; }
    }
    if (best) return best;
    // sala apertada (ex.: a secreta, com o baú no meio): aceita o tile livre mais distante do que já está lá
    for (let ty = room.y; ty < room.y + room.h; ty++) for (let tx = room.x; tx < room.x + room.w; tx++) {
      const x = (tx + 0.5) * TS, y = (ty + 0.5) * TS; if (D.collides(x, y, 13)) continue;
      const d = -Math.min(...taken.map(o => dist(o.x, o.y, x, y))); if (d < bd) { bd = d; best = { x, y, tx, ty }; }
    }
    return best;
  },
  relicLabel(r) { return r.kind === 'relic' ? 'Tocar a relíquia' : r.kind === 'scroll' ? 'Ler o pergaminho ancestral' : 'Romper o selo (iniciar provação)'; },
  useRelic(r) {
    if (r.used) return;
    if (r.kind === 'seal') { if (!this.trial) this.startTrial(r); return; }
    const id = this.pendingUltimate(r.kind === 'relic' ? 'relic' : 'secret'); if (!id) return;
    r.used = true; this.dungeon.relics = this.dungeon.relics.filter(q => q !== r);
    this.explosionFx(r.x, r.y, 60, '#ffd24a'); this.grantUltimate(id, ULTIMATE_SOURCES[ULTIMATES[id].source].via);
  },
  // ---------------------------------------------------------------- provação: ondas de inimigos no covil vazio do chefe
  startTrial(seal) {
    this.trial = { seal, wave: 0, wait: 1.2, foes: [] };
    this.sound.play('boss'); this.shake(8); this.ui.banner('Provação', `Sobreviva a ${TRIAL_WAVES} ondas`);
  },
  updateTrial(dt) {
    const T = this.trial; if (!T) return;
    if (this.player.dead) { this.trial = null; return; }
    if (dist(this.player.x, this.player.y, T.seal.x, T.seal.y) > 620) {
      for (const e of T.foes) if (!e.dead) { e.dead = true; this.spawnFx(e.x, e.y, '#c77dff'); }
      this.trial = null; this.toast('Você se afastou do selo: a provação foi interrompida.', 'warn'); return;
    }
    if (T.foes.some(e => !e.dead)) return;
    if (T.wave >= TRIAL_WAVES) {
      this.trial = null; const id = this.pendingUltimate('trial'); T.seal.used = true; this.dungeon.relics = this.dungeon.relics.filter(q => q !== T.seal);
      if (id) this.grantUltimate(id, ULTIMATE_SOURCES.trial.via); return;
    }
    T.wait -= dt; if (T.wait > 0) return;
    T.wave++; T.wait = 1.6; this.trialWave(T);
  },
  trialWave(T) {
    const D = this.dungeon, p = this.player, n = 3 + T.wave; T.foes = [];
    this.toast(`Provação: onda ${T.wave} de ${TRIAL_WAVES}`, 'boss'); this.sound.play('summon');
    for (let i = 0; i < n; i++) {
      const s = this.findSpotInRoom(D.bossRoom, p, 120); if (!s || D.collides(s.x, s.y, 13)) continue;
      const e = new Enemy(this, pick(D.enemyTypes), s.x, s.y, this.danger + 1, T.wave === TRIAL_WAVES && i < 2);
      e.alerted = true; e.noLoot = true; e.trial = true; e.xp = Math.round(e.xp * 0.5); T.foes.push(e); this.enemies.push(e); this.spawnFx(s.x, s.y, '#c77dff');
    }
  },
  // ---------------------------------------------------------------- recompensas por derrotar Campeões e chefes do Abismo
  ultimateKillReward(e) {
    if (!this.run || !ultimateAllowedIn(this.mode) || !this.ultimatesAwake() || e.trial) return;
    const U = this.progress.ultimates;
    if (e.isBoss) { if (this.def.endless) { const id = this.pendingUltimate('abyss'); if (id) this.grantUltimate(id, ULTIMATE_SOURCES.abyss.via); } return; }
    if (!e.elite) return;
    const id = this.pendingUltimate('fragments'); if (!id) return;
    U.misses++;
    if (!chance(FRAGMENT_CHANCE) && U.misses <= FRAGMENT_PITY) return;
    U.misses = 0; U.fragments = Math.min(FRAGMENTS_NEEDED, U.fragments + 1);
    this.effects.push({ type: 'stream', from: { x: e.x, y: e.y - 8 }, to: this.player, t: 0.6, max: 0.6, color: '#ffd24a' }); this.sound.play('rare');
    if (U.fragments >= FRAGMENTS_NEEDED) { U.fragments = 0; this.grantUltimate(id, ULTIMATE_SOURCES.fragments.via); }
    else { this.toast(`Fragmento de Ultimate (${U.fragments}/${FRAGMENTS_NEEDED})`, 'good'); this.save('progress'); }
  },
};
