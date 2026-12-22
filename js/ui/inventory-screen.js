/**
 * Tela de inventário: equipamentos, mochila, detalhes e comparação de itens.
 */
import { MAX_LEVEL } from '../character/attributes.js';
import { $, esc, fmt } from '../core/utils.js';
import { qualityLabel } from '../economy/economy.js';
import { CONSUMABLE, RARITY, SLOT_NAME, itemTypeLabel, statText } from '../inventory/items.js';
import { mk } from './dom.js';
import { iconURL } from './icons.js';

export function dmgRange(p) { return `${Math.round(p.power * 0.85 * p.dmgMult)}–${Math.round(p.power * 1.15 * p.dmgMult)}`; }

export function itemDetailHTML(it, p, cmp) {
  const R = RARITY[it.rarity];
  let h = `<div class="it-name" style="color:${R.color}">${esc(it.name)}</div><div class="it-type">${R.name} · ${esc(itemTypeLabel(it))}</div>`;
  if (it.kind === 'equip') {
    if (it.slot === 'weapon') {
      h += `<div class="it-main">Dano base: <b>${it.dmg}</b> · Velocidade ${Math.round(it.spd * 100)}%</div>`;
      if (it.cls !== p.cls) h += `<div class="it-down">Não pode ser usada por ${p.C.name}</div>`;
    }
    for (const k in it.stats) h += `<div class="${k === 'armor' ? 'it-main' : 'it-stat'}">${statText(k, it.stats[k])}</div>`;
    h += `<div class="muted small">Nível do item: ${it.ilvl}</div>`;
    if (it.req) h += `<div class="${it.req > p.level ? 'it-down' : 'muted small'}">Nível necessário: ${it.req}${it.req > p.level ? ` (você está no nível ${p.level})` : ''}</div>`;
    if (it.quality) h += `<div class="muted small">Qualidade: ${qualityLabel(it.quality)} (${Math.round(it.quality * 100)}% do poder médio)${it.mw ? ' · Obra-prima' : ''}</div>`;
    if (cmp && cmp !== it) {
      let lines = '';
      if (it.slot === 'weapon') { const a = it.cls === p.cls ? it.dmg : 0, b = cmp.cls === p.cls ? cmp.dmg : 0, d = a - b; if (d) lines += `<div class="${d > 0 ? 'it-up' : 'it-down'}">${d > 0 ? '▲' : '▼'} ${d > 0 ? '+' : ''}${d} Dano base</div>`; }
      const keys = new Set([...Object.keys(it.stats), ...Object.keys(cmp.stats)]);
      for (const k of keys) { const d = Math.round(((it.stats[k] || 0) - (cmp.stats[k] || 0)) * 10) / 10; if (Math.abs(d) >= 0.1) lines += `<div class="${d > 0 ? 'it-up' : 'it-down'}">${d > 0 ? '▲' : '▼'} ${statText(k, d)}</div>`; }
      h += `<div class="it-cmp"><div class="muted">Comparado ao equipado (${esc(cmp.name)}):</div>${lines || '<div class="muted">Sem diferença</div>'}</div>`;
    } else if (cmp === null && !p.equip[it.slot]) h += `<div class="it-cmp it-up">Espaço vazio: equipar este item melhora seus atributos.</div>`;
  } else {
    h += `<div class="it-desc">${esc(CONSUMABLE[it.id].desc)}</div><div>Quantidade: ${it.qty}</div>`;
  }
  h += `<div class="price" style="margin-top:6px">Valor de venda: ◆ ${fmt(it.value)}</div>`;
  return h;
}

// métodos de UI definidos neste módulo (instalados na classe com mixin())
export const inventoryScreenMethods = {
  select(sel, el) {
    this.sel = sel;
    document.querySelectorAll('#pnl-inv .sel').forEach(n => n.classList.remove('sel'));
    if (el) el.classList.add('sel');
    this.renderDetail();
  },
  renderInventory() {
    const hero = this.g.player;   // a arma equipada aparece na hora nos retratos
    if (hero) for (const id of ['portrait', 'camp-portrait']) if ($(id)) this.drawPortrait($(id), hero.cls, 0, hero.race, hero.look, hero.weapon);
    const g = this.g, p = g.player; if (!p) return;
    $('inv-gold').textContent = fmt(p.gold);
    document.querySelectorAll('.eslot').forEach(el => {
      const s = el.dataset.slot, it = p.equip[s];
      el.className = 'eslot' + (it ? ' r' + it.rarity : '') + (this.sel && this.sel.from === 'equip' && this.sel.slot === s ? ' sel' : '') + (it && s === 'weapon' && it.cls !== p.cls ? ' bad-cls' : '');
      el.innerHTML = it ? `<img src="${iconURL(it.icon, RARITY[it.rarity].color)}" alt="">` : `<div class="ph">${SLOT_NAME[s]}</div>`;
      el.title = it ? it.name : SLOT_NAME[s];
    });
    const used = p.bag.items.length, cap = p.bag.size, free = p.bag.free(), over = p.bag.over();
    const nextLvl = Math.floor((p.level - 1) / 10) * 10 + 11;   // próximo nível em que a fórmula ganha +10 espaços
    $('bag-lvl').textContent = `· Nível ${p.level}` + (nextLvl <= MAX_LEVEL ? ` · +10 espaços no nível ${nextLvl}` : '');
    $('cap-used').textContent = `${used} / ${cap}`;
    $('cap-free').textContent = over ? `${used - cap} acima da capacidade` : `${free} ${free === 1 ? 'espaço disponível' : 'espaços disponíveis'}`;
    $('cap-bar').className = 'cap-bar' + (used >= cap ? ' full' : used >= cap * 0.8 ? ' warn' : '');
    $('cap-fill').style.width = Math.min(100, used / cap * 100).toFixed(1) + '%';
    const warn = $('cap-warn');
    warn.textContent = over ? 'A mochila está acima da capacidade. Todos os itens foram preservados, mas novas coletas ficam bloqueadas até liberar espaço.' : free === 0 ? 'Mochila cheia: novas coletas estão bloqueadas. Venda, use ou descarte itens para liberar espaço.' : '';
    warn.classList.toggle('hidden', !(over || free === 0));
    const grid = $('bag-grid'); grid.innerHTML = '';
    for (let i = 0; i < Math.max(cap, used); i++) {
      const it = p.bag.items[i], d = document.createElement('div');
      d.className = 'islot' + (i >= cap ? ' over' : '') + (it ? ' r' + it.rarity : '') + (it && this.sel && this.sel.from === 'bag' && this.sel.uid === it.uid ? ' sel' : '') + (it && it.kind === 'equip' && it.slot === 'weapon' && it.cls !== p.cls ? ' bad-cls' : '');
      if (it) {
        d.innerHTML = `<img src="${iconURL(it.icon, RARITY[it.rarity].color)}" alt="">` + (it.qty > 1 ? `<span class="qty">${it.qty}</span>` : '');
        d.title = it.name;
        d.addEventListener('click', () => this.select({ from: 'bag', uid: it.uid }, d));
        d.addEventListener('dblclick', () => this.primaryAction(it));
      }
      grid.appendChild(d);
    }
    $('inv-summary').innerHTML = [['Dano', dmgRange(p)], ['Armadura', p.armor], ['Vida', `${Math.ceil(p.hp)}/${p.maxHp}`], ['Mana', `${Math.floor(p.mp)}/${p.maxMp}`], ['Crítico', Math.round(p.crit * 100) + '%']].map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('');
    this.renderDetail();
  },
  renderDetail() {
    const g = this.g, p = g.player, box = $('item-detail');
    let it = null;
    if (this.sel) it = this.sel.from === 'equip' ? p.equip[this.sel.slot] : p.bag.items.find(i => i.uid === this.sel.uid);
    if (!it) {
      box.innerHTML = `<div class="empty-detail">Selecione um item para ver os detalhes.</div><div class="it-desc" style="font-style:normal;margin-top:10px">Dica: clique duas vezes em um item para equipar ou usar.${g.state === 'camp' ? ' No acampamento você também pode vender itens.' : ''}</div>`;
      return;
    }
    const equipped = this.sel.from === 'equip';
    box.innerHTML = itemDetailHTML(it, p, !equipped && it.kind === 'equip' ? p.equip[it.slot] : undefined);
    const btns = document.createElement('div'); btns.className = 'it-btns';
    if (equipped) btns.appendChild(mk('Desequipar', 'btn sm', () => { if (p.unequip(it.slot)) { this.sel = null; this.renderInventory(); g.save(); } }));
    else {
      btns.appendChild(mk(it.kind === 'equip' ? 'Equipar' : 'Usar', 'btn sm primary', () => this.primaryAction(it)));
      if (g.state === 'camp') btns.appendChild(mk(`Vender ◆${fmt(it.value)}`, 'btn sm', () => { g.sell(it); if (!p.bag.items.includes(it)) this.sel = null; this.renderInventory(); }));
      if (g.state === 'camp' && it.kind === 'consumable' && it.qty > 1) btns.appendChild(mk(`Vender tudo ◆${fmt(it.value * it.qty)}`, 'btn sm', () => { g.sell(it, true); this.sel = null; this.renderInventory(); }));
      btns.appendChild(mk('Descartar', 'btn sm danger', () => {
        const doIt = () => { p.bag.remove(it); this.sel = null; this.renderInventory(); g.save(); g.toast('Item descartado'); };
        if (it.rarity >= 2 || it.qty > 1) this.dialog('Descartar item', `Descartar ${it.name}${it.qty > 1 ? ' (×' + it.qty + ')' : ''}? Esta ação não pode ser desfeita.`, doIt, 'Descartar'); else doIt();
      }));
    }
    box.appendChild(btns);
  },
  primaryAction(it) {
    const g = this.g, p = g.player;
    if (it.kind === 'equip') { if (p.equipItem(it)) { this.sel = { from: 'equip', slot: it.slot }; this.renderInventory(); g.save(); } }
    else if (p.useItem(it)) { if (!p.bag.items.includes(it)) this.sel = null; if (g.modal === 'inv') this.renderInventory(); g.save(); }
  },
};
