/**
 * Classe Game: laço principal, estados (menu, acampamento, masmorra), pausa, teclado e montagem dos sistemas.
 */
import { Sound } from '../audio/sound.js';
import { combatMethods } from '../combat/combat.js';
import { damageMethods } from '../combat/damage.js';
import { projectileMethods } from '../combat/projectiles.js';
import { defaultProgress, defaultStats, newWorldSeed } from './game-state.js';
import { Input } from './input.js';
import { mixin } from './mixin.js';
import { physicsMethods } from './physics.js';
import { sessionMethods } from './session.js';
import { $, clamp } from './utils.js';
import { explorationMethods } from '../dungeon/exploration.js';
import { TS } from '../dungeon/tiles.js';
import { marketMethods } from '../economy/market.js';
import { lootMethods } from '../inventory/loot.js';
import { gameSaveMethods } from '../persistence/game-save.js';
import { SaveManager } from '../persistence/save-system.js';
import { sanitizeSettings } from '../persistence/validation.js';
import { progressionMethods } from '../progression/achievements.js';
import { atlasRenderMethods } from '../render/atlas-render.js';
import { effectMethods } from '../render/effects.js';
import { hazardMethods } from '../combat/hazards.js';
import { rendererMethods } from '../render/renderer.js';
import { skillRenderMethods } from '../render/skill-render.js';
import { areaMethods } from '../skills/area.js';
import { fieldMethods } from '../skills/fields.js';
import { ultimateDiscoveryMethods } from '../progression/ultimate-discovery.js';
import { UI } from '../ui/ui.js';
import { survivalMethods } from '../world/survival.js';
import { npcMethods } from '../world/npcs.js';

export class Game {
  constructor() {
    this.cv = $('cv'); this.ctx = this.cv.getContext('2d');
    this.sound = new Sound();
    this.input = new Input(this);
    this.light = document.createElement('canvas'); this.lctx = this.light.getContext('2d');
    this.mm = $('minimap'); this.mmctx = this.mm.getContext('2d');
    this.mmBase = document.createElement('canvas'); this.mmBaseCtx = this.mmBase.getContext('2d');
    this.state = 'menu'; this.paused = false; this.modal = null; this.time = 0; this.realTime = 0;
    this.cam = { x: 0, y: 0 }; this.shakeA = 0; this.hurtFlash = 0;
    this.clearWorld();
    this.player = null; this.dungeon = null; this.mode = null; this.run = null; this.progress = defaultProgress(); this.stats = defaultStats();
    this.market = null; this.marketPerf = performance.now(); this.embers = []; this.interactable = null;
    this.quests = {}; this.achievements = []; this.floorState = null;
    this.atlas = {}; this.atlasDirty = new Set(); this.atlasRev = {}; this.worldSeed = newWorldSeed();
    this.ui = new UI(this);
    this.saves = new SaveManager(this);
    this.resize(); window.addEventListener('resize', () => this.resize());
    // ao trocar de aba, minimizar ou fechar: pausa e grava imediatamente
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.state === 'play' && !this.paused && !this.modal) this.togglePause(true); this.saves.emergencySave(); this.save('hidden', true); } });
    window.addEventListener('pagehide', () => { this.saves.emergencySave(); this.save('pagehide', true); });
    this.last = performance.now();
    this.ui.showMenu();
    requestAnimationFrame(t => this.loop(t));
    this.saves.init().then(() => this.onStorageReady(), () => this.onStorageReady());
    setInterval(() => this.tickMarket(), 1000);   // relógio do mercado (tempo real, monotônico)
  }
  // banco pronto: aplica configurações e decide entre continuar ou começar uma nova aventura
  onStorageReady() {
    const sv = this.saves;
    this.applySettings(sv.settings);
    for (const m of sv.notices) this.toast(m, 'good');
    for (const m of sv.issues) this.toast(m, 'warn');
    if (sv.hasCharacters() || sv.roster.length || sv.corrupt || sv.legacyPending) this.ui.showMenu();
    else this.ui.showClassSelect(true);
  }
  applySettings(s) { s = sanitizeSettings(s); this.sound.setSfx(s.sfx); this.sound.setMusic(s.music); this.ui.updateSoundLabels(); }
  clearWorld() { this.enemies = []; this.projectiles = []; this.effects = []; this.particles = []; this.texts = []; this.drops = []; this.telegraphs = []; this.fields = []; this.trial = null; this.hazards = []; this.npcs = []; }
  saveSettings() { this.save('settings', true); }
  resize() {
    // O mundo aberto tem muitos detalhes; em telas HiDPI a resolução nativa
    // deixa o Canvas pesado sem melhorar perceptivelmente a jogabilidade.
    this.dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = window.innerWidth, h = window.innerHeight;
    this.cssW = w; this.cssH = h;
    this.cv.width = Math.round(w * this.dpr); this.cv.height = Math.round(h * this.dpr);
    this.zoom = clamp(Math.min(w, h) / 460, 0.72, 1.8);
    this.viewW = w / this.zoom; this.viewH = h / this.zoom;
    this.light.width = Math.ceil(this.cv.width / 2); this.light.height = Math.ceil(this.cv.height / 2);
  }
  // Um erro em um sistema nunca pode parar o jogo: o próximo quadro é agendado antes de tudo
  // e cada etapa roda isolada. O erro vai para o console uma vez por mensagem.
  guard(step, fn) {
    try { fn(); } catch (err) {
      const key = step + ': ' + (err && err.message);
      if (!this.loopErrors) this.loopErrors = new Set();
      if (!this.loopErrors.has(key)) { this.loopErrors.add(key); console.error('[Crônicas de Umbra] erro em ' + step, err); }
    }
  }
  loop(now) {
    requestAnimationFrame(t => this.loop(t));
    let dt = (now - this.last) / 1000; this.last = now;
    if (!(dt > 0)) dt = 0; dt = Math.min(dt, 0.05);
    this.realTime += dt;
    if (this.state === 'play' && !this.paused && !this.modal && !this.transitioning) { this.time += dt; this.stats.time += dt; this.guard('update', () => this.update(dt)); }
    this.guard('render', () => this.render(dt));
    this.guard('interface', () => this.ui.update(dt));
  }
  transition(fn) {
    if (this.transitioning) return;
    this.transitioning = true; this.input.releaseAll();
    const f = $('fade'); f.classList.add('on');
    setTimeout(() => { try { fn(); } finally { this.transitioning = false; setTimeout(() => f.classList.remove('on'), 60); } }, 330);
  }
  togglePause(force) {
    if (this.state !== 'play' || (this.player && this.player.dead)) return;
    this.paused = force === true ? true : !this.paused;
    if (this.paused) { this.input.releaseAll(); this.ui.showPause(); this.save('pause', true); } else this.ui.hidePause();
  }
  onKey(c) {
    const ui = this.ui;
    if (ui.dialogOpen) { if (c === 'Escape') ui.closeDialog(); return; }
    if (ui.settingsOpen) { if (c === 'Escape') ui.hideSettings(); return; }
    if (ui.helpOpen) { if (c === 'Escape' || c === 'KeyH') ui.hideHelp(); return; }
    if (this.state === 'play') {
      if (this.player.dead) return;
      if (this.modal === 'npc') { ui.npcKey(c); return; }
      if (c === 'Escape' || c === 'KeyP') { if (this.modal) ui.closeModal(); else this.togglePause(); return; }
      if (this.paused) return;
      if (c === 'KeyI') { ui.toggleModal('inv'); return; }
      if (c === 'KeyC') { ui.toggleModal('char'); return; }
      if (c === 'KeyM' || c === 'Tab') { ui.toggleModal('map'); return; }
      if (this.modal) return;
      if (c === 'Digit4' || c === 'Numpad4') this.castUltimate('key');
      else if (c === 'KeyV' || c === 'KeyX') this.castRacial('key');
      else if (c === 'Digit1' || c === 'Numpad1') this.castSkill(0, 'key');
      else if (c === 'Digit2' || c === 'Numpad2') this.castSkill(1, 'key');
      else if (c === 'Digit3' || c === 'Numpad3') this.castSkill(2, 'key');
      else if (c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyK') this.dodge();
      else if (c === 'KeyQ') this.quickPotion('hp_potion');
      else if (c === 'KeyR') this.quickPotion('mp_potion');
      else if (c === 'KeyE' || c === 'KeyF' || c === 'Enter') this.interact();
    } else if (this.state === 'camp') {
      if (c === 'KeyB') ui.toggleModal('market');
      else if (c === 'KeyI') ui.toggleModal('inv');
      else if (c === 'KeyC') ui.toggleModal('char');
      else if (c === 'KeyM' || c === 'Tab') ui.toggleModal('map');
      else if (c === 'Escape' && this.modal) ui.closeModal();
    }
  }
  canAct() { return this.state === 'play' && !this.paused && !this.modal && !this.transitioning && this.player && !this.player.dead; }
  // ------------------------------------------------------------ atualização
  update(dt) {
    const p = this.player, D = this.dungeon;
    if (this.realmTransition) { this.realmTransition.t -= dt; if (this.realmTransition.t <= 0) this.realmTransition = null; }
    if (p.dead) { this.deathT -= dt; if (this.deathT <= 0) { if (this.mode === 'survival') this.finishSurvival(); else this.showDeath(); return; } }
    else { this.freePlayer(); p.update(dt); }
    if (this.state !== 'play' || this.dungeon !== D) return;
    const tx = Math.floor(p.x / TS), ty = Math.floor(p.y / TS);
    if (tx !== this.ptx || ty !== this.pty || this.fovDirty) { this.ptx = tx; this.pty = ty; this.fovDirty = false; D.computeFOV(p.x, p.y, 8.6); D.computeFlow(tx, ty); }
    if (this.mode === 'survival' && !p.dead) this.updateSurvival(dt);
    if (!p.dead) this.openDoorsNear(p);
    this.updateNpcs(dt);
    for (const e of this.enemies) {
      e.active = e.isBoss || e.alerted || (Math.abs(e.x - p.x) < 1100 && Math.abs(e.y - p.y) < 1100);
      if (!e.active || e.dead) continue;
      e.update(dt);
      if (e.alerted && !e.dead && !e.isBoss) this.openDoorsNear(e);
    }
    if (this.state !== 'play') return;
    this.separate();
    this.updateProjectiles(dt);
    this.updateEffects(dt);
    this.updateTelegraphs(dt);
    this.updateFields(dt);
    this.updateTrial(dt);
    this.updateHazards(dt);
    this.updateParticles(dt);
    this.updateDrops(dt);
    if (this.enemies.some(e => e.dead)) this.enemies = this.enemies.filter(e => !e.dead);
    this.findInteract();
    this.updateCamera(dt);
    if (this.hurtFlash > 0) this.hurtFlash -= dt;
    // salvamento periódico durante a exploração (o SaveManager só grava o que mudou)
    this.saveT = (this.saveT || 0) + dt; if (this.saveT > 15) { this.saveT = 0; this.save('periodic'); }
    this.progressT = (this.progressT || 0) + dt;
    if (this.progressT > 1) {
      this.progressT = 0;
      const d = this.syncDiscovery();
      for (const poi of d.newPois) if (poi.id !== 'start' && poi.id !== 'portal' && !poi.id.startsWith('secret')) this.toast('Ponto de interesse descoberto: ' + poi.name, 'good');
      if (this.checkProgress().changed || d.newPois.length) this.save('progress');
    }
  }
  toast(msg, type) { this.ui.toast(msg, type); }
  toastItem(it) { this.ui.toastItem(it); }
}

// cada sistema acrescenta seus métodos à classe (ver docs/DEVELOPMENT.md)
mixin(Game, areaMethods, fieldMethods, skillRenderMethods, ultimateDiscoveryMethods, gameSaveMethods, explorationMethods, progressionMethods, sessionMethods, survivalMethods, combatMethods, lootMethods, physicsMethods, damageMethods, projectileMethods, effectMethods, hazardMethods, rendererMethods, marketMethods, atlasRenderMethods, npcMethods);
