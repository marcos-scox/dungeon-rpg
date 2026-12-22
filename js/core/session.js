/**
 * Fluxo da sessão de jogo: novo personagem, continuar, acampamento, expedições, portais, morte e retorno.
 */
import { CLASSES } from '../character/classes.js';
import { Player } from '../character/player.js';
import { RACES } from '../character/races.js';
import { defaultProgress, defaultStats, newWorldSeed } from './game-state.js';
import { chance, rand } from './utils.js';
import { DUNGEONS } from '../dungeon/dungeons.js';
import { SKILL_LEVELS } from '../skills/combo-skills.js';
import { generateMarket } from '../economy/shop-generator.js';
import { makeConsumable, makeEquipment } from '../inventory/items.js';
import { newCharId } from '../persistence/save-format.js';
import { OpenWorld } from '../world/world.js';
import { SURVIVAL_CONFIG, WORLD_LAYOUT_VERSION } from '../world/world-data.js';
import { TS } from '../dungeon/tiles.js';
import { newSurvivalRun } from '../world/survival.js';

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const sessionMethods = {
  // cria um personagem novo em um slot próprio: os demais personagens deste navegador não são alterados
  newGame(race, cls, name) {
    if (!RACES[race] || !CLASSES[cls]) return false;
    const id = newCharId();
    this.saves.startNewCharacter(id);
    this.player = new Player(this, { id, race, cls, name: (name || '').trim() || 'Aventureiro', level: 1, gold: 40, createdAt: Date.now() });
    const p = this.player;
    const w = makeEquipment(1, 0, 'weapon', cls); w.dmg = Math.max(w.dmg, 8); p.bag.add(w); p.equipItem(w);
    const a = makeEquipment(1, 0, 'armor'); p.bag.add(a); p.equipItem(a);
    p.bag.add(makeConsumable('hp_potion', 4)); p.bag.add(makeConsumable('mp_potion', cls === 'mage' ? 4 : 2));
    p.recalc(); p.hp = p.maxHp; p.mp = p.maxMp;
    this.progress = defaultProgress(); this.run = null; this.stats = defaultStats();
    this.market = generateMarket(p); this.marketPerf = performance.now();
    this.quests = {}; this.achievements = []; this.floorState = null;
    this.worldSeed = newWorldSeed(); this.atlas = {}; this.atlasDirty = new Set(); this.atlasRev = {};
    this.saves.requestPersistence();
    this.enterCamp();
    this.toast(`Bem-vindo, ${p.name}, ${p.R.name} ${p.C.name}. Escolha uma masmorra para começar.`, 'good');
    return true;
  },
  continueGame() {
    const s = this.saves.getSnapshot(); if (!s) return;
    this.applySnapshot(s);
    const r = this.checkProgress(true);
    this.saves.requestPersistence();
    // volta para onde o herói estava: dentro da masmorra ou no acampamento (com a expedição pronta para retomar)
    const inDungeon = s.world.location.area === 'dungeon' && s.world.location.mode !== 'survival';
    if (this.run && !DUNGEONS[this.run.dungeon]) { this.run = null; this.floorState = null; }
    if (this.run && inDungeon) this.loadFloor(); else this.enterCamp();
    if (r.ach || r.quests) this.toast(`Progresso sincronizado: ${r.ach} conquista(s) e ${r.quests} missão(ões) registradas a partir da sua aventura.`, 'good');
  },
  enterCamp() {
    this.syncDiscovery();
    this.state = 'camp'; this.mode = null; this.paused = false; this.modal = null; this.dungeon = null; this.clearWorld();
    const p = this.player; p.dead = false; p.hp = p.maxHp; p.mp = p.maxMp; p.clearStatus(); p.dash = p.dodge = null;
    if (!this.market) { this.market = generateMarket(p); this.marketPerf = performance.now(); }
    this.input.releaseAll();
    this.ui.showCamp(); this.announceUltimates(); this.save('camp', true);
  },
  startRun(di) {
    if (!this.player || di > this.progress.unlocked || this.transitioning) return;
    this.run = { dungeon: di, floor: 1, seed: this.worldSeed }; this.floorState = null;   // mesmo mapa a cada expedição
    this.transition(() => this.loadFloor());
  },
  startSurvival() {
    if (!this.player || this.transitioning) return false;
    // A Sobrevivência é uma atividade paralela: preserve a expedição pausada para retomá-la depois.
    this.clearWorld();
    this.mode = 'survival'; this.danger = 0;
    this.dungeon = new OpenWorld(this.worldSeed); this.def = { name: 'Encruzilhada dos Exilados', endless: true, floors: 0 };
    const savedMap = this.atlas && this.atlas['survival:world'];
    const restored = this.dungeon.loadSavedExploration(savedMap);
    if (savedMap && !restored) {
      this.atlas['survival:world'] = { key: 'survival:world', worldSeed: this.dungeon.seed, layoutVersion: WORLD_LAYOUT_VERSION, packBits: this.dungeon.savedExplorationEntry().packBits, landmarks: [] };
      this.atlasDirty.add('survival:world');
      this.toast('O mundo mudou; o mapa salvo foi reiniciado', 'warn');
      this.save('survival-map-reset', true);
    }
    this.player.dead = false; this.player.hp = this.player.maxHp; this.player.mp = this.player.maxMp; this.player.clearStatus();
    this.player.st.burn = this.player.st.burnFeedback = this.player.st.burnTextDamage = this.player.st.burnSound = this.player.st.burnParticles = 0;
    this.player.x = this.dungeon.start.x; this.player.y = this.dungeon.start.y; this.player.aim = 0;
    const startTx = Math.floor(this.player.x / TS), startTy = Math.floor(this.player.y / TS);
    this.survivalRun = newSurvivalRun(this.dungeon, this.dungeon.realmAt(startTx, startTy));
    this.survivalGuardian = null; this.realmTransition = null;
    this.lastSurvival = null; this.deathT = 0; this.killedBy = null;
    this.ptx = -1; this.pty = -1; this.fovDirty = true;
    this.setupSurvivalNpcs();
    this.state = 'play'; this.paused = false; this.modal = null;
    this.cam.x = this.player.x - this.viewW / 2; this.cam.y = this.player.y - this.viewH / 2;
    this.dungeon.computeFOV(this.player.x, this.player.y); this.dungeon.computeFlow(Math.floor(this.player.x / TS), Math.floor(this.player.y / TS));
    this.ui.showGame(); this.toast('A Encruzilhada é segura. Os monstros despertam quando você se aproxima dos covis espalhados pelos reinos.', 'good');
    this.save('survival-start', true); return true;
  },
  resumeRun() { if (this.run) this.transition(() => this.loadFloor()); },
  nextFloor() {
    if (this.transitioning) return;
    this.syncDiscovery(); this.sound.play('stairs'); this.run.floor++; this.floorState = null;
    this.transition(() => this.loadFloor());
  },
  usePortal() {
    const D = this.dungeon; if (!D || !D.portal || this.transitioning) return;
    this.sound.play('teleport');
    if (!D.portal.toCamp) { this.nextFloor(); return; }
    const victory = this.pendingVictory;
    this.run = null; this.floorState = null;
    this.transition(() => { this.enterCamp(); this.toast(`${this.def.name} foi purificada!`, 'good'); if (victory) this.ui.showVictory(); });
  },
  returnToCamp(keepRun, msg) {
    if (this.mode !== 'survival') {
      this.syncDiscovery();
      this.floorState = keepRun && this.state === 'play' && this.dungeon ? this.captureFloor() : null;
      if (!keepRun) this.run = null;
    }
    this.modal = null; this.ui.closeModal(true);
    this.transition(() => { this.enterCamp(); if (msg) this.toast(msg); });
  },
  abandonRun() { this.paused = false; this.ui.hidePause(); this.returnToCamp(false, 'Você abandonou a expedição.'); },
  quitToMenu() {
    if (this.mode !== 'survival') {
      this.syncDiscovery();
      if (this.state === 'play' && this.dungeon && this.run && this.player && !this.player.dead) this.floorState = this.captureFloor();
    }
    this.save('quit', true); this.paused = false; this.modal = null; this.dungeon = null; this.clearWorld(); this.state = 'menu'; this.ui.showMenu(); },
  onLevelUp() {
    const p = this.player; this.sound.play('levelup');
    this.ui.banner(`Nível ${p.level}!`, `+3 pontos de atributo — abra Personagem (C)`);
    const n = SKILL_LEVELS.indexOf(p.level); if (n > 0) this.toast(`Nova habilidade: ${p.skillAt(n).name} (tecla ${n + 1})`, 'boss');
    this.ui.refreshSkills();
    this.effects.push({ type: 'ring', x: p.x, y: p.y, r0: 10, r1: 90, t: 0.7, max: 0.7, color: '#ffd24a', w: 8, light: 1 });
    for (let i = 0; i < 30; i++) this.particle(p.x + rand(-14, 14), p.y + rand(-10, 10), rand(-30, 30), rand(-120, -40), rand(0.6, 1.2), rand(2, 4), chance(0.5) ? '#ffd24a' : '#fff3b0');
    this.save('levelup', true);
  },
  showDeath() {
    if (this.mode === 'survival') return this.finishSurvival();
    const p = this.player, lost = Math.floor(p.gold * 0.2);
    p.gold -= lost;
    const info = { dungeon: this.run ? this.run.dungeon : 0, floor: this.run ? this.run.floor : 1, by: this.killedBy, lost };
    this.syncDiscovery();   // morrer nunca apaga o mapa descoberto
    this.lastDeath = info; this.run = null; this.state = 'dead';
    p.hp = p.maxHp; p.mp = p.maxMp; p.st.poison = 0; p.st.slow = 0; p.buffs.fury = 0; p.clearBoons();
    this.floorState = null;
    this.save('death', true);
    this.ui.showDeath(info);
  },
  retryAfterDeath() { const d = this.lastDeath ? this.lastDeath.dungeon : 0; this.player.dead = false; this.startRun(Math.min(d, this.progress.unlocked)); },
};
