/**
 * Classe UI: ligação dos botões, telas modais, diálogos, mensagens e atalhos de interface.
 */
import { mixin } from '../core/mixin.js';
import { $, esc } from '../core/utils.js';
import { RARITY } from '../inventory/items.js';
import { MAX_CHARACTERS } from '../persistence/save-format.js';
import { creationMethods } from './character-creation.js';
import { dialogueMethods } from './dialogue.js';
import { characterScreenMethods } from './character-screen.js';
import { setUiSound } from './dom.js';
import { hudMethods } from './hud.js';
import { inventoryScreenMethods } from './inventory-screen.js';
import { mapScreenMethods } from './map-screen.js';
import { marketScreenMethods } from './market-screen.js';
import { menuMethods } from './menus.js';
import { skillsPanelMethods } from './skills-panel.js';
import { settingsMethods } from './settings-screen.js';

export class UI {
  constructor(game) {
    setUiSound(game.sound);
    this.g = game; this.cache = {}; this.sel = null; this.helpOpen = false; this.dialogOpen = false; this.toastLast = {};
    this.selClass = 'warrior'; this.selRace = 'troll'; this.skillEls = [];
    this.el = {};
    for (const id of ['hud-bag', 'hp-fill', 'hp-text', 'mp-fill', 'mp-text', 'xp-fill', 'hud-level', 'hud-gold', 'hud-points', 'buffs', 'enemy-count', 'survival-hud', 'survival-phase', 'survival-time', 'survival-kills', 'survival-score', 'survival-multiplier', 'survival-record', 'prompt', 'boss-bar', 'boss-fill', 'boss-name', 'boss-text', 'tb-interact', 'tb-hp', 'tb-mp', 'tb-dodge']) this.el[id] = $(id);
    this.bind();
  }
  bind() {
    const g = this.g;
    const on = (id, fn) => $(id).addEventListener('click', e => { g.sound.init(); g.sound.play('click'); fn(e); });
    on('m-continue', () => { if (g.hasSave()) { this.hideScreens(); g.continueGame(); } });
    on('m-new', () => this.showClassSelect());
    on('m-chars', () => this.showCharacters());
    on('ch-back', () => this.showMenu());
    on('ch-new', () => this.showClassSelect());
    on('ch-import', () => this.pickImport());
    on('m-help', () => this.showHelp());
    on('m-settings', () => this.showSettings());
    on('c-back', () => this.showMenu());
    on('c-import', () => this.pickImport());
    $('cb-start').addEventListener('click', e => { e.stopPropagation(); $('c-start').click(); });
    on('c-start', async () => {
      const name = $('hero-name').value;
      if (g.saves.roster.length >= MAX_CHARACTERS) { this.dialog('Limite de personagens', `Este navegador já tem ${MAX_CHARACTERS} personagens. Exclua ou exporte um deles em Personagens para criar outro.`, null, 'Fechar'); return; }
      if (g.player) { await g.saves.flush(true); await g.saves.waitIdle(); g.stopSession(); }   // grava o personagem anterior antes de criar outro
      this.hideScreens(); g.newGame(this.selRace, this.selClass, name);
    });
    on('camp-inv', () => this.toggleModal('inv'));
    on('camp-char', () => this.toggleModal('char'));
    on('camp-save', () => { g.save('manual', true); const done = () => g.toast(g.saves.error ? 'Não foi possível salvar agora; nova tentativa em instantes.' : 'Jogo salvo', g.saves.error ? 'warn' : 'good'); g.saves.waitIdle().then(done); });
    on('camp-settings', () => this.showSettings());
    on('camp-atlas', () => this.toggleModal('map'));
    on('camp-market', () => this.toggleModal('market'));
    on('camp-play', () => { $('camp-mode-modal').classList.remove('hidden'); });
    on('camp-mode-close', () => { $('camp-mode-modal').classList.add('hidden'); });
    on('mode-dungeons', () => this.showDungeonMode());
    on('mode-survival', () => this.showSurvivalPrep());
    on('survival-back-lobby', () => this.showCamp());
    on('survival-start', () => { this.hideScreens(); this.g.startSurvival(); });
    on('dungeon-back-lobby', () => this.showCamp());
    document.querySelectorAll('.camp-nav-btn').forEach(btn => btn.addEventListener('click', () => {
      document.querySelectorAll('.camp-nav-btn').forEach(other => other.classList.remove('active'));
      btn.classList.add('active');
    }));
    on('mk-close', () => this.closeModal());
    $('map-region').addEventListener('change', e => { this.mapKey = e.target.value; this.renderMap(); });
    on('p-settings', () => this.showSettings());
    on('s-close', () => this.hideSettings());
    on('s-sfx', () => { g.sound.setSfx(!g.sound.sfxOn); g.saveSettings(); this.updateSoundLabels(); });
    on('s-music', () => { g.sound.setMusic(!g.sound.musicOn); g.saveSettings(); this.updateSoundLabels(); });
    on('s-export', async () => { const b = $('s-export'); b.disabled = true; try { await g.exportSave(); } catch (e) { this.dialog('Falha ao exportar', 'Não foi possível gerar o arquivo: ' + (e && e.message || e), null, 'Fechar'); } b.disabled = false; this.renderSettings(); });
    on('s-import', () => this.pickImport());
    on('s-delete', () => this.confirmDelete());
    $('import-file').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; this.onImportFile(f); });
    on('camp-menu', () => g.quitToMenu());
    on('p-resume', () => g.togglePause());
    on('p-inv', () => this.openModal('inv'));
    on('p-char', () => this.openModal('char'));
    on('p-help', () => this.showHelp());
    on('p-sound', () => { g.sound.setSfx(!g.sound.sfxOn); g.saveSettings(); this.updateSoundLabels(); });
    on('p-music', () => { g.sound.setMusic(!g.sound.musicOn); g.saveSettings(); this.updateSoundLabels(); });
    on('p-abandon', () => this.dialog('Abandonar expedição', 'Você voltará ao acampamento e o progresso de andares desta masmorra será perdido. Itens, ouro e experiência são mantidos.', () => g.abandonRun(), 'Abandonar'));
    on('p-menu', () => g.quitToMenu());
    on('d-retry', () => { this.hideScreens(); g.retryAfterDeath(); });
    on('d-camp', () => { this.hideScreens(); g.enterCamp(); });
    on('survival-result-retry', () => { this.hideScreens(); g.startSurvival(); });
    on('survival-result-camp', () => { this.hideScreens(); g.enterCamp(); });
    on('v-continue', () => $('scr-victory').classList.add('hidden'));
    on('h-close', () => this.hideHelp());
    on('inv-close', () => this.closeModal());
    on('char-close', () => this.closeModal());
    on('char-name-edit', () => this.beginNameEdit());
    on('char-name-save', () => this.saveNameEdit());
    on('char-name-cancel', () => this.cancelNameEdit());
    on('map-close', () => this.closeModal());
    on('npc-close', () => this.closeNpcDialog());
    on('inv-sort', () => { g.player.bag.sort(); this.renderInventory(); g.save('inventory'); });
    on('btn-inv', () => this.toggleModal('inv'));
    on('btn-char', () => this.toggleModal('char'));
    on('btn-map', () => this.toggleModal('map'));
    on('btn-pause', () => g.togglePause());
    on('dlg-ok', () => { const fn = this.dlgFn; this.closeDialog(); if (fn) fn(); });
    on('dlg-cancel', () => this.closeDialog());
    $('minimap').addEventListener('click', () => this.toggleModal('map'));
    $('hud-points').addEventListener('click', () => this.toggleModal('char'));
    for (const id of ['pnl-inv', 'pnl-char', 'pnl-map', 'pnl-market']) $(id).addEventListener('pointerdown', e => { if (e.target.id === id) this.closeModal(); });
    document.querySelectorAll('.eslot').forEach(el => {
      el.addEventListener('click', () => { this.select({ from: 'equip', slot: el.dataset.slot }, el); });
      el.addEventListener('dblclick', () => { if (g.player.unequip(el.dataset.slot)) { this.sel = null; this.renderInventory(); g.save(); } });
    });
    $('hero-name').addEventListener('keydown', e => { if (e.key === 'Enter') $('c-start').click(); });
    $('char-name-input').addEventListener('keydown', e => { if (e.key === 'Enter') this.saveNameEdit(); else if (e.key === 'Escape') this.cancelNameEdit(); });
  }
  hideScreens() { for (const id of ['scr-menu', 'scr-class', 'scr-chars', 'scr-camp', 'scr-dungeons', 'scr-survival-prep', 'scr-pause', 'scr-death', 'scr-survival-results', 'scr-victory']) $(id).classList.add('hidden'); if (this.settingsOpen) this.hideSettings(); }
  hideHud() { $('hud').classList.add('hidden'); $('touch').classList.add('hidden'); this.bossBar(null); }
  // ---------------------------------------------------------------- mensagens
  toast(msg, type) {
    const now = performance.now(); if (this.toastLast[msg] && now - this.toastLast[msg] < 1200) return; this.toastLast[msg] = now;
    const box = $('toasts'), d = document.createElement('div'); d.className = 'toast' + (type ? ' ' + type : ''); d.textContent = msg; box.appendChild(d);
    while (box.children.length > 5) box.removeChild(box.firstChild);
    setTimeout(() => d.remove(), 3300);
  }
  toastItem(it) {
    const box = $('toasts'), d = document.createElement('div'); d.className = 'toast';
    d.innerHTML = `Obtido: <span style="color:${RARITY[it.rarity].color}">${esc(it.name)}</span>${it.qty > 1 ? ' ×' + it.qty : ''}`;
    box.appendChild(d); while (box.children.length > 5) box.removeChild(box.firstChild);
    setTimeout(() => d.remove(), 3300);
  }
  banner(a, b) { const el = $('banner'); el.querySelector('.b1').textContent = a; el.querySelector('.b2').textContent = b || ''; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
  dialog(title, text, onOk, okLabel, html) {
    $('dlg-title').textContent = title;
    if (html) $('dlg-text').innerHTML = text; else $('dlg-text').textContent = text;
    $('dlg-ok').textContent = okLabel || 'Confirmar';
    $('dlg-cancel').classList.toggle('hidden', !onOk);
    $('dlg-text').style.textAlign = html ? 'left' : 'center';
    this.dlgFn = onOk; this.dialogOpen = true; $('dialog').classList.remove('hidden');
  }
  closeDialog() { this.dialogOpen = false; this.dlgFn = null; $('dialog').classList.add('hidden'); }
  showHelp() { this.helpOpen = true; $('scr-help').classList.remove('hidden'); }
  hideHelp() { this.helpOpen = false; $('scr-help').classList.add('hidden'); }
  showPause() { this.updateSoundLabels(); $('scr-pause').classList.remove('hidden'); }
  hidePause() { $('scr-pause').classList.add('hidden'); }
  updateSoundLabels() {
    const s = this.g.sound;
    $('s-sfx').textContent = s.sfxOn ? 'Ligados' : 'Desligados';
    $('s-music').textContent = s.musicOn ? 'Ligada' : 'Desligada';
    $('p-sound').textContent = 'Som: ' + (s.sfxOn ? 'Ligado' : 'Desligado');
    $('p-music').textContent = 'Música: ' + (s.musicOn ? 'Ligada' : 'Desligada');
  }
  // ---------------------------------------------------------------- painéis
  openModal(name) {
    const g = this.g; if (!g.player) return;
    if (name === 'map' && g.state !== 'play' && !Object.keys(g.atlas).length) { g.toast('Nenhuma região descoberta ainda. Entre em uma masmorra para começar o atlas.'); return; }
    if (name === 'map') this.mapKey = g.state === 'play' && g.dungeon ? g.dungeon.atlasKey : this.mapKey;
    if (name === 'market' && g.state !== 'camp') { g.toast('O mercado fica no acampamento.'); return; }
    this.closeModal(true);
    g.modal = name; g.input.releaseAll();
    $({ inv: 'pnl-inv', char: 'pnl-char', map: 'pnl-map', market: 'pnl-market' }[name]).classList.remove('hidden');
    if (name === 'inv') { this.sel = null; this.renderInventory(); }
    else if (name === 'char') this.renderCharacter();
    else if (name === 'market') this.renderMarket();
    else this.renderMap();
  }
  closeModal(silent) {
    for (const id of ['pnl-inv', 'pnl-char', 'pnl-map', 'pnl-market']) $(id).classList.add('hidden');
    if (this.npc) { clearInterval(this.npcTimer); this.npcTyping = false; this.npc = null; $('npc-dlg').classList.add('hidden'); }
    const had = !!this.g.modal; this.g.modal = null;
    if (had && !silent) this.g.save();
    if (this.g.state === 'camp') this.renderCamp();
  }
  toggleModal(name) { if (this.g.modal === name) this.closeModal(); else this.openModal(name); }
}

// cada sistema acrescenta seus métodos à classe (ver docs/DEVELOPMENT.md)
mixin(UI, menuMethods, creationMethods, settingsMethods, marketScreenMethods, hudMethods, skillsPanelMethods, inventoryScreenMethods, characterScreenMethods, mapScreenMethods, dialogueMethods);
