/**
 * Itens: raridades, atributos, bases de equipamentos, consumíveis e geração aleatória.
 */
import { CLASSES } from '../character/classes.js';
import { clamp, pick, rand, randi, uid, weighted } from '../core/utils.js';

// ---------- itens ----------
export const RARITY = [
  { name: 'Comum', color: '#cfcfcf', mult: 1.0, affixes: 0, value: 1 },
  { name: 'Incomum', color: '#5bd862', mult: 1.12, affixes: 1, value: 2.2 },
  { name: 'Raro', color: '#4f95ff', mult: 1.26, affixes: 2, value: 4.5 },
  { name: 'Épico', color: '#b96bff', mult: 1.42, affixes: 3, value: 9 },
  { name: 'Lendário', color: '#ff9d2a', mult: 1.62, affixes: 4, value: 20 },
];

export const SLOTS = ['weapon', 'helmet', 'armor', 'boots', 'ring'];

export const SLOT_NAME = { weapon: 'Arma', helmet: 'Capacete', armor: 'Armadura', boots: 'Botas', ring: 'Anel' };

export const STAT = {
  str: { n: 'Força' }, def: { n: 'Defesa' }, int: { n: 'Inteligência' }, agi: { n: 'Agilidade' },
  hp: { n: 'Vida máxima' }, mp: { n: 'Mana máxima' }, armor: { n: 'Armadura' },
  crit: { n: 'Chance de crítico', pct: true }, aspd: { n: 'Velocidade de ataque', pct: true },
  mspd: { n: 'Velocidade de movimento', pct: true }, leech: { n: 'Roubo de vida', pct: true },
  mregen: { n: 'Regeneração de mana', suf: '/s', dec: true }, dmgp: { n: 'Dano', pct: true },
};

export const AFFIX_POOL = [
  { s: 'str', lo: l => 1 + l * 0.35, hi: l => 3 + l * 0.7 },
  { s: 'def', lo: l => 1 + l * 0.35, hi: l => 3 + l * 0.7 },
  { s: 'int', lo: l => 1 + l * 0.35, hi: l => 3 + l * 0.7 },
  { s: 'agi', lo: l => 1 + l * 0.35, hi: l => 3 + l * 0.7 },
  { s: 'hp', lo: l => 8 + l * 4, hi: l => 16 + l * 8 },
  { s: 'mp', lo: l => 6 + l * 2.5, hi: l => 12 + l * 5 },
  { s: 'crit', lo: () => 2, hi: () => 7 },
  { s: 'aspd', lo: () => 3, hi: () => 11 },
  { s: 'mspd', lo: () => 3, hi: () => 8 },
  { s: 'leech', lo: () => 1, hi: () => 4 },
  { s: 'mregen', lo: l => 0.5 + l * 0.05, hi: l => 1.5 + l * 0.12, dec: true },
  { s: 'dmgp', lo: () => 4, hi: () => 15 },
];

export const WEAPON_BASES = {
  warrior: [{ n: 'Espada Longa', icon: 'sword', spd: 1, m: 1 }, { n: 'Machado de Guerra', icon: 'axe', spd: 0.9, m: 1.12 }, { n: 'Maça Cravejada', icon: 'mace', spd: 0.85, m: 1.18 }, { n: 'Montante', icon: 'sword2', spd: 0.8, m: 1.28 }],
  mage: [{ n: 'Cajado de Freixo', icon: 'staff', spd: 1, m: 1 }, { n: 'Varinha Arcana', icon: 'wand', spd: 1.18, m: 0.86 }, { n: 'Orbe Sombrio', icon: 'orb', spd: 0.9, m: 1.12 }],
  archer: [{ n: 'Arco Curto', icon: 'bow', spd: 1.15, m: 0.88 }, { n: 'Arco Longo', icon: 'bow2', spd: 0.95, m: 1.08 }, { n: 'Besta Pesada', icon: 'crossbow', spd: 0.8, m: 1.26 }],
};

export const ARMOR_BASES = {
  armor: ['Gibão de Couro', 'Cota de Malha', 'Peitoral de Placas', 'Armadura Rúnica'],
  helmet: ['Capuz de Couro', 'Elmo de Ferro', 'Elmo de Aço Negro', 'Coroa Rúnica'],
  boots: ['Botas de Couro', 'Botas Reforçadas', 'Grevas de Aço', 'Grevas Rúnicas'],
  ring: ['Anel de Cobre', 'Anel de Prata', 'Anel de Ouro', 'Anel Rúnico'],
};

export const SUFFIX = [null, ['do Viajante', 'da Vigília', 'do Lobo', 'do Caçador'], ['da Tempestade', 'do Corvo', 'das Sombras', 'da Lua Negra'], ['do Abismo', 'da Ruína', 'do Dragão Negro', 'dos Condenados']];

export const LEGENDARY = {
  warrior: ['Quebra-Reis', 'Lâmina do Crepúsculo', 'Fúria de Gorthan'],
  mage: ['Cajado de Mórbius', 'Olho do Vazio', 'Cetro das Mil Chamas'],
  archer: ['Sussurro da Morte', 'Arco de Ébano Eterno', 'Corda do Vendaval'],
  armor: ['Égide do Último Rei', 'Pele do Wyrm Negro'], helmet: ['Coroa dos Condenados', 'Elmo do Arauto'],
  boots: ['Passos do Espectro', 'Grevas do Andarilho Eterno'], ring: ['Anel da Eternidade', 'Selo do Lich'],
};

export const CONSUMABLE = {
  hp_potion: { name: 'Poção de Vida', icon: 'potion_hp', rarity: 0, value: 10, stack: 20, desc: 'Restaura 45% da vida máxima.' },
  mp_potion: { name: 'Poção de Mana', icon: 'potion_mp', rarity: 0, value: 10, stack: 20, desc: 'Restaura 55% da mana máxima.' },
  fury_elixir: { name: 'Elixir da Fúria', icon: 'elixir', rarity: 2, value: 40, stack: 10, desc: 'Por 40 segundos: +35% de dano e +15% de velocidade de ataque.' },
  reveal_scroll: { name: 'Pergaminho de Revelação', icon: 'map', rarity: 1, value: 25, stack: 10, desc: 'Revela todo o mapa do andar atual, incluindo baús e escadas.' },
  return_scroll: { name: 'Pergaminho de Retorno', icon: 'scroll', rarity: 1, value: 30, stack: 10, desc: 'Leva você em segurança ao acampamento. O andar atual pode ser retomado depois.' },
  tome: { name: 'Tomo do Conhecimento', icon: 'tome', rarity: 3, value: 150, stack: 10, desc: 'Concede +1 ponto de atributo permanente.' },
  // runas: deixadas pelos monstros do mapa aberto (Sobrevivência); só servem para vender
  rune_shard: { name: 'Fragmento de Runa', icon: 'rune_shard', rarity: 0, value: 8, stack: 99, rune: true, realm: 'crossroads', desc: 'Lasca rúnica das criaturas da Encruzilhada. Venda no Mercado de Umbra.' },
  rune_air: { name: 'Runa do Vento', icon: 'rune_air', rarity: 1, value: 12, stack: 99, rune: true, realm: 'air', desc: 'Cristal que zumbe com as correntes de Altavento. Venda no Mercado de Umbra.' },
  rune_water: { name: 'Runa da Maré', icon: 'rune_water', rarity: 1, value: 18, stack: 99, rune: true, realm: 'water', desc: 'Pedra úmida que nunca seca, tirada dos espíritos de Maréluz. Venda no Mercado de Umbra.' },
  rune_earth: { name: 'Runa da Pedra', icon: 'rune_earth', rarity: 2, value: 26, stack: 99, rune: true, realm: 'earth', desc: 'Núcleo rúnico dos golems de Velhapedra. Venda no Mercado de Umbra.' },
  rune_fire: { name: 'Runa do Fogo', icon: 'rune_fire', rarity: 2, value: 36, stack: 99, rune: true, realm: 'fire', desc: 'Brasa cristalizada das criaturas de Ignara. Venda no Mercado de Umbra.' },
  rune_ancient: { name: 'Runa Ancestral', icon: 'rune_ancient', rarity: 4, value: 250, stack: 20, rune: true, realm: null, desc: 'Coração rúnico de um Guardião de reino. O mercador paga muito bem por ela.' },
};

// runa deixada pelos monstros de cada reino do mapa aberto
export const RUNE_BY_REALM = { crossroads: 'rune_shard', air: 'rune_air', water: 'rune_water', earth: 'rune_earth', fire: 'rune_fire' };

export const RUNE_IDS = ['rune_shard', 'rune_air', 'rune_water', 'rune_earth', 'rune_fire', 'rune_ancient'];

export const isRune = it => !!(it && it.kind === 'consumable' && CONSUMABLE[it.id] && CONSUMABLE[it.id].rune);

export function makeConsumable(id, qty) { const c = CONSUMABLE[id]; return { uid: uid(), kind: 'consumable', id, name: c.name, icon: c.icon, rarity: c.rarity, qty: qty || 1, value: c.value }; }

export function rollRarity(danger, bonus) {
  bonus = bonus || 0;
  const w = [Math.max(6, 62 - danger * 2.2 - bonus * 18), 27 + danger * 0.4, 8 + danger * 0.55 + bonus * 6, 2 + danger * 0.32 + bonus * 3.5, 0.35 + danger * 0.1 + bonus * 1.4];
  return weighted(w);
}

export function makeEquipment(ilvl, rarity, slot, cls) {
  ilvl = Math.max(1, Math.round(ilvl)); rarity = clamp(rarity, 0, 4);
  const R = RARITY[rarity];
  slot = slot || pick(['weapon', 'weapon', 'armor', 'helmet', 'boots', 'ring']);
  const it = { uid: uid(), kind: 'equip', slot, rarity, ilvl, stats: {} };
  const tier = clamp(Math.floor((ilvl - 1) / 4), 0, 3);
  let base;
  if (slot === 'weapon') {
    cls = cls || pick(['warrior', 'mage', 'archer']);
    const b = pick(WEAPON_BASES[cls]); base = b.n;
    it.cls = cls; it.icon = b.icon; it.spd = b.spd; it.base = b.n;
    it.dmg = Math.max(3, Math.round((6 + ilvl * 2.4) * b.m * R.mult * rand(0.92, 1.08)));
  } else {
    base = ARMOR_BASES[slot][tier]; it.icon = slot; it.base = base;
    if (slot === 'armor') it.stats.armor = Math.round((3 + ilvl * 1.7) * R.mult * rand(0.9, 1.1));
    if (slot === 'helmet') it.stats.armor = Math.round((1.5 + ilvl * 0.85) * R.mult * rand(0.9, 1.1));
    if (slot === 'boots') { it.stats.armor = Math.round((1 + ilvl * 0.6) * R.mult * rand(0.9, 1.1)); it.stats.mspd = randi(3, 6); }
    if (slot === 'ring') { const s = pick(['str', 'def', 'int', 'agi']); it.stats[s] = Math.max(1, Math.round((1 + ilvl * 0.4) * R.mult)); }
  }
  const pool = AFFIX_POOL.slice();
  for (let i = 0; i < R.affixes && pool.length; i++) {
    const a = pool.splice(randi(0, pool.length - 1), 1)[0];
    let v = rand(a.lo(ilvl), a.hi(ilvl)) * (1 + rarity * 0.08);
    v = a.dec ? Math.round(v * 10) / 10 : Math.max(1, Math.round(v));
    it.stats[a.s] = Math.round(((it.stats[a.s] || 0) + v) * 10) / 10;
  }
  it.name = rarity === 4 ? pick(LEGENDARY[slot === 'weapon' ? cls : slot]) : base + (rarity > 0 ? ' ' + pick(SUFFIX[rarity]) : '');
  it.value = Math.round((8 + ilvl * 4) * R.value);
  return it;
}

export function statText(k, v) { const S = STAT[k]; const val = S.dec ? (+v).toFixed(1) : Math.round(v); return `${v >= 0 ? '+' : ''}${val}${S.pct ? '%' : ''}${S.suf || ''} ${S.n}`; }

export function itemTypeLabel(it) {
  if (it.kind === 'consumable') return CONSUMABLE[it.id] && CONSUMABLE[it.id].rune ? 'Runa · venda no mercado' : it.id.indexOf('potion') >= 0 ? 'Poção' : 'Item especial';
  if (it.slot === 'weapon') return 'Arma · ' + CLASSES[it.cls].name;
  return SLOT_NAME[it.slot];
}
