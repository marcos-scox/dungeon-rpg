/**
 * Classes jogáveis (Cavaleiro, Mago, Arqueiro): atributos-base, ataque e habilidades.
 */
// O id interno 'warrior' foi mantido para os saves e as armas existentes continuarem válidos; o nome exibido é Cavaleiro.
export const CLASSES = {
  warrior: {
    id: 'warrior', name: 'Cavaleiro', color: '#a8382a', accent: '#d9a441',
    hp: 140, hpL: 16, mp: 40, mpL: 4, speed: 150, base: { str: 8, def: 7, int: 2, agi: 4 }, primary: 'str',
    atkCd: 0.5, range: 64, attack: { name: 'Golpe de Espada', icon: 'sword', desc: 'Golpe corpo a corpo em arco que atinge vários inimigos.' },
    desc: 'Guerreiro de espada e escudo. Muita vida e defesa, luta corpo a corpo e protege-se atrás do escudo.',
    role: 'Corpo a corpo · Tanque', pros: ['Vida e defesa altas', 'Força elevada: golpes que atingem grupos', 'Escudo reduz o dano recebido'], cons: ['Precisa encostar nos inimigos', 'Pouca mana', 'Velocidade normal'],
    skills: ['cleave', 'bulwark', 'charge']
  },
  mage: {
    id: 'mage', name: 'Mago', color: '#3a4fbf', accent: '#8fd3ff',
    hp: 85, hpL: 9, mp: 120, mpL: 12, speed: 150, base: { str: 2, def: 3, int: 9, agi: 5 }, primary: 'int',
    atkCd: 0.48, range: 0, attack: { name: 'Projétil Arcano', icon: 'arcane', desc: 'Dispara um projétil mágico à distância.' },
    desc: 'Canaliza fogo e magia arcana. Muita mana e inteligência, magias devastadoras à distância.',
    role: 'Distância · Magia em área', pros: ['Inteligência e mana altas', 'Magias em área à distância', 'Recargas mais curtas'], cons: ['Menor defesa física', 'Pouca vida', 'Depende de mana'],
    skills: ['fireball', 'chain', 'arcburst']
  },
  archer: {
    id: 'archer', name: 'Arqueiro', color: '#3c7a35', accent: '#c9e27a',
    hp: 100, hpL: 11, mp: 60, mpL: 6, speed: 178, base: { str: 4, def: 4, int: 3, agi: 9 }, primary: 'agi',
    atkCd: 0.5, range: 0, attack: { name: 'Disparo', icon: 'arrow', desc: 'Dispara uma flecha veloz à distância.' },
    desc: 'Caçador ágil e veloz. Ataques à distância precisos, mais críticos e maior velocidade de movimento.',
    role: 'Distância · Críticos', pros: ['Agilidade e velocidade altas', '+5% de chance de crítico', 'Ataca de longe'], cons: ['Vida e defesa medianas', 'Pouca mana', 'Dano em área limitado'],
    skills: ['pierce', 'rain', 'snipe']
  },
};

export const CLASS_ORDER = ['warrior', 'mage', 'archer'];
