/**
 * Atributos, curva de experiência e nível máximo.
 */
export const ATTR_INFO = {
  str: { n: 'Força', d: 'Dano do Cavaleiro e vida' },
  def: { n: 'Defesa', d: 'Armadura, vida e regeneração' },
  int: { n: 'Inteligência', d: 'Dano do Mago, mana e recarga' },
  agi: { n: 'Agilidade', d: 'Dano do Arqueiro, crítico e velocidade' },
};

export const xpForLevel = l => Math.round(45 * Math.pow(l, 1.55) + 15);

export const MAX_LEVEL = 60;
