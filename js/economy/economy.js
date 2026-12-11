/**
 * Configuração da economia do mercado e cálculo de preços pelo poder real dos itens.
 */
import { clamp } from '../core/utils.js';
import { AFFIX_POOL, RARITY, WEAPON_BASES, makeEquipment } from '../inventory/items.js';

// Tudo o que define a economia do mercado fica aqui, para ajustar o balanceamento sem mexer no código.
export const MARKET_CONFIG = {
  cycleMs: 30 * 60 * 1000,                   // renovação a cada 30 min de tempo real
  rarityWeights: [55, 25, 13, 5, 2],         // distribuição inicial: Comum, Incomum, Raro, Épico, Lendário (%)
  // ajustes contra excesso de itens poderosos (aplicados por item gerado):
  rarityMinLevel: [1, 1, 1, 5, 10],          // épico só a partir do nível 5; lendário só a partir do nível 10
  rarityCap: [99, 99, 3, 2, 1],              // máximo por estoque: 3 raros, 2 épicos, 1 lendário
  // a chance de épicos e lendários cresce com o nível: [nível inicial, nível final, fração do peso no nível inicial]
  rarityRamp: { 3: [5, 15, 0.5], 4: [10, 25, 0.25] },
  equipFixed: ['weapon', 'weapon', 'armor', 'helmet', 'boots', 'ring'],   // variedade garantida
  equipExtra: 2,                              // + 2 equipamentos de tipo aleatório
  ownClassWeapon: 0.75,                       // chance de cada arma ser da classe do personagem (a 1ª sempre é)
  aboveLevelChance: 0.15, aboveLevel: [2, 5], // às vezes aparecem itens de nível superior
  belowLevelChance: 0.10, belowLevel: [3, 6], // e às vezes itens mais simples
  masterworkChance: 0.06,                     // qualidade especial "Obra-prima": +10% nos atributos
  priceRanges: [[50, 150], [150, 400], [500, 1500], [2000, 6000], [10000, 30000]],   // referência por raridade (níveis 1–25)
  priceLevelSpan: 24,                         // a faixa de preço é percorrida do nível de item 1 ao 25
  slotUtility: { weapon: 1.15, armor: 1.05, helmet: 0.9, boots: 0.9, ring: 1.0 },
  otherClassWeapon: 0.8,                      // arma de outra classe vale menos para quem compra
  resaleMax: 0.25,                            // revenda ao comerciante: no máximo 25% do preço de compra
  consumables: [
    { id: 'hp_potion', chance: 1, qty: [8, 12], price: L => 30 + L * 3 },
    { id: 'mp_potion', chance: 1, qty: [6, 10], price: L => 30 + L * 3 },
    { id: 'return_scroll', chance: 0.9, qty: [2, 3], price: L => 120 + L * 6 },
    { id: 'reveal_scroll', chance: 0.7, qty: [1, 2], price: L => 100 + L * 5 },
    { id: 'fury_elixir', chance: 0.4, qty: [1, 2], price: L => 450 + L * 25 },
    { id: 'tome', chance: 0.12, qty: [1, 1], price: L => 2400 + L * 120 },
  ],
};

// ---------------- poder do item
// Cada atributo é medido em relação ao valor típico dele naquele nível de item, para que nenhum tipo de atributo
// domine a conta. O dano da arma e a armadura base pesam o dobro de um atributo extra.
export function statNorm(k, slot, ilvl, rarity) {
  const R = RARITY[rarity];
  if (k === 'armor') { const f = { armor: [3, 1.7], helmet: [1.5, 0.85], boots: [1, 0.6] }[slot]; if (f) return (f[0] + ilvl * f[1]) * R.mult / 2; }
  if (k === 'mspd' && slot === 'boots') return 4.5;
  const a = AFFIX_POOL.find(x => x.s === k);
  return a ? (a.lo(ilvl) + a.hi(ilvl)) / 2 * (1 + rarity * 0.08) : 1;
}

export function itemPowerScore(it) {
  let s = 0;
  for (const k in it.stats || {}) s += Math.max(0, it.stats[k]) / statNorm(k, it.slot, it.ilvl, it.rarity);
  if (it.slot === 'weapon') { const b = (WEAPON_BASES[it.cls] || []).find(x => x.n === it.base) || { m: 1 }; s += 2 * it.dmg / ((6 + it.ilvl * 2.4) * b.m * RARITY[it.rarity].mult); }
  return Math.max(0.05, s);
}

// poder médio de um item do mesmo tipo, nível e raridade (amostragem, com cache)
export const EXPECTED_SCORE = {};

export function expectedPowerScore(slot, ilvl, rarity, cls) {
  const k = slot + '|' + ilvl + '|' + rarity + '|' + (slot === 'weapon' ? cls : '');
  if (EXPECTED_SCORE[k] == null) { let t = 0; for (let i = 0; i < 40; i++) t += itemPowerScore(makeEquipment(ilvl, rarity, slot, cls)); EXPECTED_SCORE[k] = t / 40; }
  return EXPECTED_SCORE[k];
}

export function qualityLabel(q) { return q >= 1.15 ? 'Excepcional' : q >= 1.05 ? 'Superior' : q >= 0.95 ? 'Padrão' : q >= 0.85 ? 'Inferior' : 'Precária'; }

export const roundPrice = v => v >= 5000 ? Math.round(v / 50) * 50 : v >= 1000 ? Math.round(v / 10) * 10 : Math.max(5, Math.round(v / 5) * 5);

// preço de um equipamento: raridade × nível do item × poder real dos atributos × utilidade × qualidade especial
export function marketPrice(it, buyerCls) {
  const C = MARKET_CONFIG, [lo, hi] = C.priceRanges[it.rarity];
  const t = clamp((it.ilvl - 1) / C.priceLevelSpan, 0, 1);
  const base = lo * Math.pow(hi / lo, t) * (it.ilvl > C.priceLevelSpan + 1 ? 1 + 0.04 * (it.ilvl - C.priceLevelSpan - 1) : 1);
  const quality = itemPowerScore(it) / expectedPowerScore(it.slot, it.ilvl, it.rarity, it.cls);
  const qMult = Math.pow(clamp(quality, 0.7, 1.6), 1.5);
  const util = C.slotUtility[it.slot] * (it.slot === 'weapon' && it.cls !== buyerCls ? C.otherClassWeapon : 1);
  const special = it.mw ? 1.3 : 1;
  const price = roundPrice(base * qMult * util * special);
  return { price, quality: Math.round(quality * 100) / 100, parts: { base: Math.round(base), quality: Math.round(qMult * 100) / 100, utility: util, special } };
}
