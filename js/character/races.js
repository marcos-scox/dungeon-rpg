/**
 * Raças jogáveis, seus modificadores de atributos e habilidades raciais.
 */
// ---------- raças: modificam os atributos naturais (aplicados só no cálculo dos atributos efetivos, nunca nos valores-base)
// mods: frações sobre os atributos efetivos — hp (vida máxima), def (defesa e armadura), str, agi, int, res (resistência)
export const RACES = {
  troll: {
    id: 'troll', name: 'Troll', mods: { hp: 0.30, def: 0.10 }, racial: 'regen', skin: '#6f9a5a', scale: [1.1, 1.1],
    desc: 'Criaturas enormes das cavernas, com corpo que se recompõe de quase qualquer ferida.',
    pros: ['+30% de vida máxima', '+10% de defesa', 'Regeneração em pleno combate'], cons: ['Nenhum bônus ofensivo', 'Regeneração com recarga longa'],
  },
  ogre: {
    id: 'ogre', name: 'Ogro', mods: { str: 0.25, hp: 0.20, agi: -0.10 }, racial: 'devastate', skin: '#a08a68', scale: [1.2, 1.12],
    desc: 'Brutamontes das colinas. Força descomunal e pancadas que derrubam qualquer um.',
    pros: ['+25% de força', '+20% de vida máxima', 'Golpe Devastador com atordoamento'], cons: ['−10% de agilidade (menos crítico e velocidade)'],
  },
  elf: {
    id: 'elf', name: 'Elfo', mods: { agi: 0.20, int: 0.15, hp: -0.10 }, racial: 'elfstep', skin: '#f1d6b8', scale: [0.94, 1.06],
    desc: 'Povo antigo das florestas. Ágil, sábio e quase impossível de acertar quando se move.',
    pros: ['+20% de agilidade', '+15% de inteligência', 'Passo Élfico: velocidade e esquiva'], cons: ['−10% de vida máxima'],
  },
  dwarf: {
    id: 'dwarf', name: 'Anão', mods: { def: 0.25, hp: 0.15, agi: -0.10 }, racial: 'stoneskin', skin: '#e0ad86', scale: [1.14, 0.86],
    desc: 'Forjadores das montanhas. Couro duro como rocha e teimosia lendária.',
    pros: ['+25% de defesa', '+15% de vida máxima', 'Pele de Pedra reduz o dano pela metade'], cons: ['−10% de agilidade (menos crítico e velocidade)'],
  },
  viking: {
    id: 'viking', name: 'Viking', mods: { str: 0.20, hp: 0.15, res: 0.10 }, racial: 'nordic', skin: '#e8bf98', scale: [1.06, 1.04],
    desc: 'Guerreiros dos mares do norte. Fortes, resistentes ao veneno e à magia, e furiosos em batalha.',
    pros: ['+20% de força', '+15% de vida máxima', '+10% de resistência', 'Fúria Nórdica aumenta o dano'], cons: ['Nenhum bônus de agilidade ou inteligência'],
  },
};

export const RACE_ORDER = ['troll', 'ogre', 'elf', 'dwarf', 'viking'];

export const DEFAULT_RACE = 'viking';   // personagens criados antes das raças recebem esta raça (só bônus, nenhuma penalidade)

export const RACIALS = {
  regen: { id: 'regen', name: 'Regeneração', icon: 'regen', cd: 24, dur: 5, heal: 0.35, desc: 'Recupera 35% da vida máxima ao longo de 5 s, mesmo em combate.' },
  devastate: { id: 'devastate', name: 'Golpe Devastador', icon: 'devastate', cd: 14, desc: 'Pancada brutal à frente: 380% de dano, atordoa por 1,2 s e arremessa os inimigos.' },
  elfstep: { id: 'elfstep', name: 'Passo Élfico', icon: 'elfstep', cd: 20, dur: 6, desc: 'Por 6 s: +35% de velocidade de movimento e 35% de chance de esquivar de qualquer ataque.' },
  stoneskin: { id: 'stoneskin', name: 'Pele de Pedra', icon: 'stoneskin', cd: 22, dur: 6, desc: 'Por 6 s: reduz em 50% todo o dano recebido e impede empurrões.' },
  nordic: { id: 'nordic', name: 'Fúria Nórdica', icon: 'nordic', cd: 25, dur: 6, desc: 'Por 6 s: +25% de dano causado e +10% de velocidade de ataque.' },
};

export const MOD_NAMES = { hp: 'vida máxima', def: 'defesa', str: 'força', agi: 'agilidade', int: 'inteligência', res: 'resistência' };

export function raceModsText(r) { return Object.keys(r.mods).map(k => `${r.mods[k] > 0 ? '+' : '−'}${Math.round(Math.abs(r.mods[k]) * 100)}% de ${MOD_NAMES[k]}`); }
