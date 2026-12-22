/**
 * Mercado no jogo: relógio de renovação protegido contra mudança do relógio do sistema, compra e venda.
 */
import { clamp, fmt } from '../core/utils.js';
import { generateMarket } from './shop-generator.js';
import { CONSUMABLE, RUNE_IDS, isRune, makeConsumable } from '../inventory/items.js';

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const marketMethods = {
  // ------------------------------------------------------------ mercador
  // ---------------- relógio do mercado
  // Enquanto o jogo está aberto, o tempo conta pelo relógio monotônico do navegador (performance.now), que não muda
  // quando alguém altera o relógio do sistema. Com o jogo fechado, conta o tempo desde o maior horário já visto
  // (marca d'água): voltar o relógio não dá crédito, e adiantá-lo de novo só rende depois de passar a marca.
  marketForSave() {
    const m = this.market; if (!m) return null;
    const o = Object.assign({}, m); o.remainingMs = Math.max(0, Math.round(m.remainingMs / 1000) * 1000); o.nextRefreshAt = Math.round(m.nextRefreshAt / 1000) * 1000;
    return o;
  },
  reconcileMarket() {
    const p = this.player; if (!p) return;
    const now = Date.now(); this.marketPerf = performance.now();
    if (!this.market) { this.market = generateMarket(p, null, now); return; }   // personagem sem mercado (save antigo): primeiro estoque
    const m = this.market;
    const credit = Math.max(0, now - m.highWater);   // tempo real com o jogo fechado
    m.highWater = Math.max(m.highWater, now);
    m.remainingMs -= credit;
    if (m.remainingMs <= 0) this.renewMarket('offline', now);
    else m.nextRefreshAt = now + m.remainingMs;
  },
  tickMarket() {
    const m = this.market, p = this.player; if (!m || !p) return;
    const t = performance.now(), dt = clamp(t - this.marketPerf, 0, 7 * 864e5); this.marketPerf = t;
    const now = Date.now(); if (now > m.highWater) m.highWater = now;   // registra, mas não credita, saltos do relógio do sistema
    m.remainingMs -= dt; m.nextRefreshAt = now + m.remainingMs;
    if (m.remainingMs <= 0) this.renewMarket('cycle', now);
    this.ui.marketClock();
  },
  // só é chamado quando um ciclo termina de verdade: nunca ao recarregar a página
  renewMarket(why, now) {
    const p = this.player; if (!p) return;
    this.market = generateMarket(p, this.market, now || Date.now());
    if (this.state === 'camp' || this.state === 'play') this.toast('O mercador renovou o estoque.', 'good');
    if (this.state === 'camp') this.ui.renderCamp();
    if (this.modal === 'market') this.ui.renderMarket();
    this.save('market', true);
  },
  marketLot(id) { return this.market ? this.market.lots.find(l => l.id === id) : null; },
  // motivo pelo qual um lote não pode ser comprado agora (ou null)
  lotBlock(l) {
    const p = this.player;
    if (!l || l.qty <= 0) return 'Esgotado';
    if (p.gold < l.price) return 'Ouro insuficiente';
    if (p.bag.over() || (p.bag.full() && !(l.item.kind === 'consumable' && p.bag.items.some(s => s.kind === 'consumable' && s.id === l.item.id && s.qty < CONSUMABLE[s.id].stack)))) return 'Mochila cheia';
    return null;
  },
  buyLot(id) {
    const l = this.marketLot(id), p = this.player; if (!p) return false;
    const why = this.lotBlock(l);
    if (why) { this.toast(why === 'Esgotado' ? 'Este item está esgotado.' : why === 'Ouro insuficiente' ? `Ouro insuficiente: faltam ◆ ${fmt(l.price - p.gold)}.` : 'Mochila cheia: libere espaço para comprar.', 'warn'); this.sound.play('error'); return false; }
    const it = l.item.kind === 'consumable' ? makeConsumable(l.item.id, 1) : l.item;
    if (!p.bag.add(it)) { this.toast('Mochila cheia: libere espaço para comprar.', 'warn'); this.sound.play('error'); return false; }
    p.gold -= l.price; l.qty--;
    if (l.item.kind === 'equip') this.market.lots = this.market.lots.filter(x => x !== l);   // peça única: sai do estoque
    this.sound.play('coin'); this.sound.play('pickup');
    this.toast(`Comprado: ${it.name} por ◆ ${fmt(l.price)}`, 'good');
    if (it.kind === 'equip' && it.req > p.level) this.toast(`Guardado na mochila: requer nível ${it.req} para equipar.`);
    this.save('market', true);
    return true;
  },
  sell(item, all) {
    if (this.state !== 'camp') return;
    const p = this.player;
    if (item.kind === 'consumable' && all) {   // vende a pilha inteira
      const n = item.qty, total = item.value * n; p.bag.remove(item); p.gold += total;
      if (isRune(item)) this.stats.runeGold = (this.stats.runeGold || 0) + total;
      this.sound.play('coin'); this.toast(`Vendido: ${item.name} ×${n} por ◆ ${total}`); this.save('inventory'); return;
    }
    if (item.kind === 'consumable') p.bag.consume(item); else p.bag.remove(item);
    if (isRune(item)) this.stats.runeGold = (this.stats.runeGold || 0) + item.value;
    p.gold += item.value; this.sound.play('coin'); this.toast(`Vendido por ◆ ${item.value}`); this.save('inventory');
  },
  // ---------------- runas: o mercado paga o valor cheio; a mercadora da Encruzilhada, uma fração
  runeSummary(rate = 1) {
    const p = this.player, by = {}; let count = 0, total = 0;
    if (!p) return { count, total, by };
    for (const it of p.bag.items) if (isRune(it)) { const v = Math.floor(CONSUMABLE[it.id].value * rate); by[it.id] = by[it.id] || { id: it.id, name: it.name, icon: it.icon, rarity: it.rarity, qty: 0, unit: v }; by[it.id].qty += it.qty; count += it.qty; total += v * it.qty; }
    return { count, total, by, list: RUNE_IDS.filter(id => by[id]).map(id => by[id]) };
  },
  sellRunes(rate = 1, onlyId = null, who = 'O mercador') {
    const p = this.player; if (!p) return 0;
    let total = 0, count = 0;
    for (const it of p.bag.items.slice()) {
      if (!isRune(it) || (onlyId && it.id !== onlyId)) continue;
      total += Math.floor(CONSUMABLE[it.id].value * rate) * it.qty; count += it.qty; p.bag.remove(it);
    }
    if (!count) { this.toast('Você não tem runas para vender.', 'warn'); this.sound.play('error'); return 0; }
    p.gold += total; this.stats.runeGold = (this.stats.runeGold || 0) + total;
    this.sound.play('coin'); this.sound.play('pickup');
    this.toast(`${who} comprou ${count} runa(s) por ◆ ${fmt(total)}.`, 'good');
    this.save('market', true);
    return total;
  },
};
