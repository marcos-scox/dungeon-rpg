/**
 * Dados das masmorras: temas visuais, perigo, inimigos e chefes.
 */
export const THEMES = {
  crypt: { floor: '#34333b', top: '#2a2931', face: '#47444f', deco: 'bones', light: '255,170,90', dark: '4,3,8' },
  nest: { floor: '#2d3228', top: '#252a21', face: '#3b4434', deco: 'webs', light: '190,255,140', dark: '3,6,3' },
  fort: { floor: '#3b3028', top: '#30251d', face: '#4d3b2d', deco: 'blood', light: '255,150,70', dark: '7,3,2' },
  hell: { floor: '#3b2523', top: '#331816', face: '#57261f', deco: 'lava', light: '255,110,50', dark: '9,2,1' },
  tomb: { floor: '#2d2937', top: '#262131', face: '#3c344a', deco: 'runes', light: '190,130,255', dark: '5,2,9' },
  abyss: { floor: '#27252c', top: '#1f1d24', face: '#35323c', deco: 'mixed', light: '170,190,255', dark: '2,2,6' },
};

export const DUNGEONS = [
  { name: 'Catacumbas Esquecidas', floors: 3, danger: 1, boss: 'lich', enemies: ['goblin', 'goblin', 'skeleton', 'skeleton', 'spider'], theme: THEMES.crypt, desc: 'Túneis de ossos sob a cidade em ruínas.' },
  { name: 'Ninho da Viúva', floors: 3, danger: 4, boss: 'spiderQueen', enemies: ['spider', 'spider', 'spider', 'goblin', 'skeleton'], theme: THEMES.nest, desc: 'Cavernas cobertas de teias e ovos pulsantes.' },
  { name: 'Fortaleza Sangrenta', floors: 3, danger: 7, boss: 'warlord', enemies: ['orc', 'orc', 'goblin', 'goblin', 'skeleton', 'spider'], theme: THEMES.fort, desc: 'O bastião dos clãs orcs, manchado de sangue.' },
  { name: 'Abismo Infernal', floors: 3, danger: 10, boss: 'archdemon', enemies: ['demon', 'demon', 'orc', 'skeleton', 'knight'], theme: THEMES.hell, desc: 'Uma fenda ardente onde demônios atravessam o véu.' },
  { name: 'Cripta dos Condenados', floors: 3, danger: 13, boss: 'fallenKing', enemies: ['knight', 'knight', 'demon', 'skeleton', 'orc', 'spider'], theme: THEMES.tomb, desc: 'O túmulo do rei que vendeu a alma às trevas.' },
  { name: 'Abismo Eterno', floors: 0, endless: true, danger: 16, boss: null, enemies: ['goblin', 'skeleton', 'spider', 'orc', 'demon', 'knight', 'knight', 'demon'], theme: THEMES.abyss, desc: 'Andares sem fim. Um chefe aguarda a cada 5 andares.' },
];
