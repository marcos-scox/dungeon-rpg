/**
 * Geração do estoque do mercado: raridade por item, nível dos itens e lotes limitados.
 */
import { CLASS_ORDER } from '../character/classes.js';
import { chance, clamp, pick, randi, weighted } from '../core/utils.js';
import { MARKET_CONFIG, marketPrice, roundPrice } from './economy.js';
import { STAT, makeConsumable, makeEquipment } from '../inventory/items.js';

export const MARKET_CATEGORIES = [
  { id: 'all', n: 'Tudo' }, { id: 'weapon', n: 'Armas' }, { id: 'armor', n: 'Armaduras' }, { id: 'helmet', n: 'Capacetes' },
  { id: 'boots', n: 'Botas' }, { id: 'ring', n: 'Anéis e acessórios' }, { id: 'potion', n: 'Poções' }, { id: 'special', n: 'Itens especiais' },
];

export function lotCategory(it) { if (it.kind === 'equip') return it.slot; return it.id.indexOf('potion') >= 0 ? 'potion' : 'special'; }

// raridade de um item do mercado: distribuição configurada + nível mínimo + limite por estoque
export function rollMarketRarity(level, counts, rnd) {
  const C = MARKET_CONFIG, w = C.rarityWeights.map((x, r) => {
    if (level < C.rarityMinLevel[r]) return 0;
    const rp = C.rarityRamp[r]; return rp ? x * (rp[2] + (1 - rp[2]) * clamp((level - rp[0]) / (rp[1] - rp[0]), 0, 1)) : x;
  });
  let r = weighted(w, rnd);
  while (r > 0 && (counts[r] || 0) >= C.rarityCap[r]) r--;   // estoque já tem o máximo dessa raridade: cai para a anterior
  counts[r] = (counts[r] || 0) + 1;
  return r;
}

export function marketItemLevel(level) {
  const C = MARKET_CONFIG, b = Math.max(1, level - 2 + randi(-1, 1)), roll = Math.random();
  if (roll < C.aboveLevelChance) return level + randi(C.aboveLevel[0], C.aboveLevel[1]);
  if (roll < C.aboveLevelChance + C.belowLevelChance) return Math.max(1, level - randi(C.belowLevel[0], C.belowLevel[1]));
  return b;
}

// gera um estoque novo para o personagem (chamado só quando um ciclo termina ou quando o personagem ainda não tem mercado)
export function generateMarket(player, prev, now) {
  const C = MARKET_CONFIG, L = player.level, cycle = (prev && prev.cycle || 0) + 1, lots = [], counts = {};
  let seq = 0; const lid = () => 'm' + cycle + '-' + (++seq);
  const slots = C.equipFixed.slice(); for (let i = 0; i < C.equipExtra; i++) slots.push(pick(['weapon', 'armor', 'helmet', 'boots', 'ring']));
  let weapons = 0;
  for (const slot of slots) {
    const ilvl = marketItemLevel(L), rarity = rollMarketRarity(L, counts);
    const cls = slot === 'weapon' ? (weapons++ === 0 || chance(C.ownClassWeapon) ? player.cls : pick(CLASS_ORDER.filter(c => c !== player.cls))) : null;
    const it = makeEquipment(ilvl, rarity, slot, cls);
    if (chance(C.masterworkChance)) {   // qualidade especial: atributos 10% maiores
      it.mw = true; it.name += ' (Obra-prima)';
      for (const k in it.stats) it.stats[k] = STAT[k] && STAT[k].dec ? Math.round(it.stats[k] * 11) / 10 : Math.round(it.stats[k] * 1.1);
      if (it.dmg) it.dmg = Math.round(it.dmg * 1.1);
    }
    it.req = Math.max(1, it.ilvl);   // nível necessário para equipar (só itens do mercado)
    const mp = marketPrice(it, player.cls);
    it.quality = mp.quality;
    it.value = Math.max(1, Math.min(it.value, Math.floor(mp.price * C.resaleMax)));   // revenda: no máximo 25% do preço
    lots.push({ id: lid(), item: it, price: mp.price, qty: 1, stock: 1, parts: mp.parts });
  }
  for (const c of C.consumables) {
    if (!chance(c.chance)) continue;
    const q = randi(c.qty[0], c.qty[1]), it = makeConsumable(c.id, 1);
    lots.push({ id: lid(), item: it, price: roundPrice(c.price(L)), qty: q, stock: q });
  }
  const t = now || Date.now();
  return { v: 1, cycle, level: L, generatedAt: t, cycleMs: C.cycleMs, remainingMs: C.cycleMs, nextRefreshAt: t + C.cycleMs, highWater: t, lots };
}
