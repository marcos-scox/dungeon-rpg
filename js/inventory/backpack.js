/**
 * Mochila com capacidade por nível (30 + 10 a cada 10 níveis).
 */
import { CONSUMABLE } from './items.js';

// capacidade da mochila: capacidade = 30 + floor((nivel - 1) / 10) * 10 → nível 1–10 = 30, 11–20 = 40, 21–30 = 50... (sem limite de faixa)
export const bagCapacity = level => 30 + Math.floor((Math.max(1, Math.floor(level)) - 1) / 10) * 10;

export class Inventory {
  // size = capacidade atual, calculada pelo nível do herói (bagCapacity); nunca é lida do save
  constructor(size) { this.size = size || 30; this.items = []; }
  full() { return this.items.length >= this.size; }
  free() { return Math.max(0, this.size - this.items.length); }
  over() { return this.items.length > this.size; }
  add(item) {
    if (this.over()) return false;   // acima da capacidade: preserva tudo, mas bloqueia novas coletas
    if (item.kind === 'consumable') {
      const max = CONSUMABLE[item.id].stack;
      for (const st of this.items) {
        if (item.qty <= 0) break;
        if (st.kind === 'consumable' && st.id === item.id && st.qty < max) { const n = Math.min(max - st.qty, item.qty); st.qty += n; item.qty -= n; }
      }
      if (item.qty <= 0) return true;
    }
    if (this.full()) return false;
    this.items.push(item); return true;
  }
  remove(item) { const i = this.items.indexOf(item); if (i >= 0) this.items.splice(i, 1); }
  find(id) { return this.items.find(i => i.kind === 'consumable' && i.id === id); }
  count(id) { let n = 0; for (const i of this.items) if (i.kind === 'consumable' && i.id === id) n += i.qty; return n; }
  consume(item) { item.qty--; if (item.qty <= 0) this.remove(item); }
  sort() {
    const order = { weapon: 0, armor: 1, helmet: 2, boots: 3, ring: 4 };
    this.items.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'consumable' ? 1 : -1;
      if (a.kind === 'equip') return (order[a.slot] - order[b.slot]) || (b.rarity - a.rarity) || (b.ilvl - a.ilvl);
      return a.id < b.id ? -1 : a.id > b.id ? 1 : b.qty - a.qty;
    });
  }
}
