/**
 * Caixa de diálogo dos NPCs: retrato, nome, texto com efeito de digitação e opções.
 * Teclado: Enter/Espaço/E avançam ou escolhem a primeira opção, 1–5 escolhem uma opção, Esc fecha.
 */
import { $, esc } from '../core/utils.js';

const val = (v, g) => (typeof v === 'function' ? v(g) : v);

// métodos de UI definidos neste módulo (instalados na classe com mixin())
export const dialogueMethods = {
  openNpcDialog(npc, node) {
    const g = this.g;
    this.closeModal(true);
    g.modal = 'npc'; g.input.releaseAll();
    this.npc = npc; $('npc-dlg').classList.remove('hidden');
    $('npc-name').textContent = npc.name; $('npc-title').textContent = npc.title || '';
    this.drawPortrait($('npc-portrait'), npc.cls, 0, npc.race, npc.look || null, npc.weapon || null);
    this.showNpcNode(node || 'start');
  },
  showNpcNode(id) {
    const g = this.g, npc = this.npc; if (!npc) return;
    const node = npc.dialog[id] || npc.dialog.start; this.npcNode = id;
    const text = val(node.text, g);
    this.npcFull = text; this.npcShown = 0; this.npcTyping = true;
    $('npc-text').textContent = '';
    const box = $('npc-opts'); box.innerHTML = '';
    (node.options || [{ label: 'Até logo', end: true }]).forEach((o, i) => {
      const b = document.createElement('button'); b.className = 'npc-opt';
      b.innerHTML = `<span class="k">${i + 1}</span>${esc(val(o.label, g))}`;
      b.addEventListener('click', () => { g.sound.play('click'); this.chooseNpcOption(i); });
      box.appendChild(b);
    });
    clearInterval(this.npcTimer);
    this.npcTimer = setInterval(() => {
      if (!this.npcTyping) { clearInterval(this.npcTimer); return; }
      this.npcShown = Math.min(this.npcFull.length, this.npcShown + 2);
      $('npc-text').textContent = this.npcFull.slice(0, this.npcShown);
      if (this.npcShown >= this.npcFull.length) { this.npcTyping = false; clearInterval(this.npcTimer); }
    }, 16);
  },
  skipNpcTyping() { if (!this.npcTyping) return false; this.npcTyping = false; clearInterval(this.npcTimer); $('npc-text').textContent = this.npcFull; return true; },
  chooseNpcOption(i) {
    const g = this.g, npc = this.npc; if (!npc) return;
    const node = npc.dialog[this.npcNode] || npc.dialog.start, o = (node.options || [{ end: true }])[i];
    if (!o) return;
    this.skipNpcTyping();
    if (o.action) { const next = g.npcAction(npc, o.action); if (next) { this.showNpcNode(next); return; } }
    if (o.end) { this.closeNpcDialog(); return; }
    if (o.go) this.showNpcNode(o.go);
  },
  npcKey(c) {
    if (c === 'Escape') { this.closeNpcDialog(); return; }
    if (c === 'Enter' || c === 'Space' || c === 'KeyE' || c === 'KeyF') { if (!this.skipNpcTyping()) this.chooseNpcOption(0); return; }
    const m = /^(?:Digit|Numpad)([1-9])$/.exec(c);
    if (m) this.chooseNpcOption(+m[1] - 1);
  },
  closeNpcDialog() {
    clearInterval(this.npcTimer); this.npcTyping = false;
    $('npc-dlg').classList.add('hidden');
    if (this.g.modal === 'npc') this.g.modal = null;
    this.npc = null;
  },
};
