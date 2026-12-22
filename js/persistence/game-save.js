/**
 * Ponte entre o jogo e o salvamento: montar e aplicar seções, importar, exportar, trocar e excluir personagens.
 */
import { CLASSES } from '../character/classes.js';
import { Player } from '../character/player.js';
import { RACES } from '../character/races.js';
import { defaultProgress, defaultStats } from '../core/game-state.js';
import { buildExportFile } from './save-file.js';

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const gameSaveMethods = {
  // ------------------------------------------------------------ fluxo de jogo
  hasSave() { return this.saves.hasSave(); },
  // ponto único de salvamento: urgentes gravam já; os demais são agrupados pelo SaveManager
  save(reason, urgent) {
    if (!this.saves) return Promise.resolve(false);
    if (this.player && reason !== 'settings') this.checkProgress();
    return this.saves.request(reason, urgent);
  },
  // monta cada seção gravada no IndexedDB a partir do estado atual
  buildSection(s) {
    const p = this.player;
    switch (s) {
      case 'settings': return { sfx: this.sound.sfxOn, music: this.sound.musicOn };
      case 'character': return { id: p.id, name: p.name, race: p.race, cls: p.cls, createdAt: p.createdAt, look: p.look, level: p.level, xp: p.xp, hp: p.dead ? p.maxHp : Math.round(p.hp), mp: Math.round(p.mp),
        base: { str: p.base.str, def: p.base.def, int: p.base.int, agi: p.base.agi }, points: p.points, gold: p.gold,
        skills: { ids: p.skillIds.slice(), unlocked: p.skillIds.map((id, i) => p.skillUnlocked(i)), ultimate: p.ultimate, racial: p.racial.id, cooldowns: p.cds.map(c => Math.max(0, Math.round(c * 10) / 10)) }, buffs: { fury: Math.max(0, Math.round(p.buffs.fury)) } };
      case 'inventory': return { bag: p.bag.items, equip: p.equip };
      case 'progress': {
        const st = {}; for (const k in this.stats) st[k] = k === 'time' ? Math.floor(this.stats[k]) : this.stats[k];
        return { unlocked: this.progress.unlocked, bosses: this.progress.bosses, endlessBest: this.progress.endlessBest, victory: !!this.progress.victory, survival: this.progress.survival, ultimates: this.progress.ultimates, quests: this.quests, stats: st, market: this.marketForSave() };
      }
      case 'world': {
        const inDungeon = this.state === 'play' && !!this.dungeon && !!this.run && this.mode !== 'survival';
        const ex = inDungeon ? this.captureFloor() : (this.run ? this.floorState : null);
        const location = inDungeon ? { area: 'dungeon', x: Math.round(p.x), y: Math.round(p.y) } : { area: this.state === 'menu' ? 'menu' : 'camp' };
        return { run: this.run, location, exploration: ex || null, worldSeed: this.worldSeed };
      }
      case 'achievements': return { unlocked: this.achievements };
    }
    return null;
  },
  // reconstrói o estado do jogo a partir de um salvamento validado
  applySnapshot(s) {
    const c = s.character;
    this.player = new Player(this, Object.assign({}, c, { ultimate: c.skills.ultimate, bag: s.inventory.bag, equip: s.inventory.equip }));
    const p = this.player;
    c.skills.cooldowns.forEach((v, i) => { if (i < p.cds.length) p.cds[i] = v; });
    p.buffs.fury = c.buffs.fury || 0;
    const pr = s.progress;
    this.progress = { unlocked: pr.unlocked, bosses: pr.bosses.slice(), endlessBest: pr.endlessBest, victory: pr.victory, survival: pr.survival || defaultProgress().survival, ultimates: pr.ultimates || defaultProgress().ultimates };
    this.quests = pr.quests || {}; this.stats = Object.assign(defaultStats(), pr.stats);
    this.market = pr.market || null;
    this.achievements = s.achievements.unlocked.slice();
    this.run = s.world.run; this.floorState = s.world.exploration;
    this.worldSeed = s.world.worldSeed;
    this.atlas = JSON.parse(JSON.stringify(s.atlas.floors)); this.atlasDirty = new Set(); this.atlasRev = {};
    this.applySettings(s.settings);
    this.reconcileMarket();
  },
  // encerra a sessão em memória antes de importar ou excluir, para que nenhum salvamento automático sobrescreva os dados
  stopSession() {
    this.saves.cancel(); this.state = 'menu'; this.paused = false; this.modal = null;
    this.ui.closeModal(true); this.ui.hidePause(); this.ui.hideHud();
    this.dungeon = null; this.clearWorld(); this.player = null; this.run = null; this.floorState = null; this.boss = null;
  },
  async importSave(data, mode) {
    if (this.player) { await this.saves.flush(true); await this.saves.waitIdle(); }
    this.stopSession();
    const id = await this.saves.importSnapshot(data, mode);
    this.ui.showMenu();
    return id;
  },
  // exclui o personagem ativo (Configurações) ou qualquer personagem da lista
  async deleteSave(id) {
    const slot = id || this.saves.slot;
    if (this.player && this.player.id === slot) this.stopSession();
    await this.saves.deleteCharacter(slot);
    if (!this.player) { this.progress = defaultProgress(); this.stats = defaultStats(); this.quests = {}; this.achievements = []; }
    this.ui.showMenu();
  },
  // troca de personagem: grava o atual, carrega o escolhido e continua de onde ele parou
  async selectCharacter(id) {
    if (this.player) { await this.saves.flush(true); await this.saves.waitIdle(); }
    this.stopSession();
    await this.saves.loadSlot(id);
    this.ui.hideScreens();
    this.continueGame();
  },
  async exportSave(id) {
    if (this.player && this.state !== 'menu') { await this.saves.flush(true); await this.saves.waitIdle(); }
    const snap = id ? await this.saves.readSnapshot(id) : this.saves.getSnapshot();
    if (!snap) { this.toast('Ainda não há progresso salvo para exportar.', 'warn'); return null; }
    const file = buildExportFile(snap);
    const slug = String(snap.character.name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'heroi';
    const d = new Date(), pad = n => String(n).padStart(2, '0');
    const rc = RACES[snap.character.race] ? RACES[snap.character.race].name : '', cl = CLASSES[snap.character.cls].name;
    const tag = (rc + '-' + cl).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const name = `cronicas-de-umbra_${slug}_${tag}_nivel-${snap.character.level}_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    this.toast('Salvamento exportado: ' + name, 'good');
    return name;
  },
};
