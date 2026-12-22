/**
 * Dados das 45 habilidades principais: três para cada combinação de raça e classe.
 */
// Campos: cost (mana), costPct (fração da mana máxima, somada ao custo), cd (recarga em s), mult (dano = poder × mult),
// r (raio), range (alcance), dur (duração), tick (intervalo dos efeitos contínuos). O texto de dano exibido sai de mult/hit,
// e a execução (skills/cast-*.js) lê estes mesmos números: ajustar aqui muda o jogo e a tela ao mesmo tempo.
export const SKILL_LEVELS = [1, 10, 20];   // nível exigido pelas habilidades 1, 2 e 3

export const COMBO_SKILLS = {
  // ---------------------------------------------------------------- TROLL — força, impacto e regeneração
  seismic_fist: { name: 'Punho Sísmico', cost: 14, cd: 4.5, mult: 2.6, r: 78, reach: 50, hit: 'em área à frente', desc: 'Soco brutal que racha o chão à frente e empurra quem estiver na área.' },
  war_scar: { name: 'Cicatriz de Guerra', cost: 20, cd: 16, dur: 6, dr: 0.3, dmgUp: 0.25, desc: 'As cicatrizes endurecem por 6 s: −30% de dano recebido e +25% de dano causado.' },
  regen_impact: { name: 'Impacto Regenerativo', cost: 22, cd: 10, mult: 3.2, range: 92, heal: 0.3, healCap: 0.25, hit: 'em arco', desc: 'Pancada que devolve em vida 30% do dano causado (até 25% da vida máxima).' },
  blood_totem: { name: 'Totem de Sangue', cost: 28, cd: 15, mult: 0.35, r: 125, dur: 8, tick: 0.5, heal: 0.25, healCap: 0.012, hit: 'a cada 0,5 s', desc: 'Finca um totem por 8 s que drena os inimigos por perto e devolve parte do dano em vida.' },
  thunder_wave: { name: 'Onda Trovejante', cost: 26, cd: 9, mult: 2, r: 190, hit: 'ao redor', desc: 'Onda de trovão que se espalha, arremessa os inimigos para longe e atordoa por 0,4 s.' },
  vital_transfusion: { name: 'Transfusão Vital', cost: 10, costPct: 0.2, cd: 14, mult: 2.4, r: 145, heal: 0.18, hit: 'ao redor', desc: 'Sacrifica 20% da mana máxima (além do custo) para recuperar 18% da vida e ferir os inimigos próximos.' },
  brutal_arrow: { name: 'Flecha Brutal', cost: 16, cd: 5, mult: 2.9, hit: 'em linha', desc: 'Flecha do tamanho de uma lança: atravessa os inimigos e os empurra com força.' },
  thorn_rain: { name: 'Chuva de Espinhos', cost: 26, cd: 11, mult: 0.6, r: 100, range: 380, dur: 2, tick: 0.25, hit: 'por impacto', desc: 'Espinhos caem na área do alvo por 2 s e deixam os inimigos lentos.' },
  wild_hunt: { name: 'Caçada Selvagem', cost: 24, cd: 18, dur: 7, dmgUp: 0.25, aspdUp: 0.4, desc: 'Instinto de caça por 7 s: +40% de velocidade dos disparos e +25% de dano.' },
  // ---------------------------------------------------------------- OGRO — durabilidade, defesa e golpes pesados
  crushing_hammer: { name: 'Martelo Devastador', cost: 16, cd: 6, mult: 2.8, r: 84, reach: 58, stun: 1.2, hit: 'em área à frente', desc: 'Um martelo gigante desaba à frente e atordoa por 1,2 s.' },
  flesh_wall: { name: 'Muralha de Carne', cost: 24, cd: 18, dur: 5, dr: 0.6, desc: 'Trava o corpo por 5 s: −60% de dano recebido e nenhum empurrão.' },
  ogre_quake: { name: 'Terremoto do Ogro', cost: 28, cd: 12, mult: 2.4, r: 170, slow: 3, hit: 'ao redor', desc: 'Pisa no chão e faz a terra tremer: dano em volta e lentidão por 3 s.' },
  rock_skin: { name: 'Pele de Rocha', cost: 24, cd: 18, dur: 10, dr: 0.15, shield: 0.3, desc: 'Placas de rocha mágica por 10 s: absorvem dano igual a 30% da vida máxima e reduzem o restante em 15%.' },
  gravity_orb: { name: 'Orbe Gravitacional', cost: 30, cd: 12, mult: 0.35, burst: 1.3, r: 150, dur: 3, tick: 0.4, hit: 'a cada 0,4 s (+130% no colapso)', desc: 'Esfera que avança devagar, puxa os inimigos por 3 s e implode no fim.' },
  stone_prison: { name: 'Prisão de Pedra', cost: 30, cd: 13, mult: 1.6, r: 95, range: 360, stun: 2.5, hit: 'na área do alvo', desc: 'Rochas brotam do chão e aprisionam os inimigos por 2,5 s.' },
  crusher_shot: { name: 'Projétil Esmagador', cost: 18, cd: 6, mult: 3, r: 52, stun: 0.6, hit: 'no impacto', desc: 'Pedregulho disparado com o arco: acerta como um aríete, empurra longe e atordoa por 0,6 s.' },
  colossal_trap: { name: 'Armadilha Colossal', cost: 22, cd: 12, mult: 1.8, r: 80, range: 220, dur: 15, stun: 2.5, max: 2, hit: 'ao fechar', desc: 'Mandíbulas de ferro no chão: prendem por 2,5 s quem pisar e quem estiver em volta. Até 2 armadas.' },
  demolisher: { name: 'Disparo Demolidor', cost: 28, cd: 10, mult: 2.9, r: 120, hit: 'em área', desc: 'Projétil recheado de pólvora que explode em uma área grande.' },
  // ---------------------------------------------------------------- ELFO — necromancia, almas e espíritos
  spectral_blade: { name: 'Lâmina Espectral', cost: 15, cd: 4.5, mult: 1.8, necro: 0.8, range: 94, hit: 'físico +80% necromântico', desc: 'Corte em arco que fere o corpo e a alma. A parte necromântica ignora a armadura.' },
  soul_guardian: { name: 'Guardião das Almas', cost: 24, cd: 18, dur: 8, share: 0.4, shield: 0.35, desc: 'Um espírito protege você por 8 s: absorve 40% de cada golpe, até somar 35% da vida máxima.' },
  reaper: { name: 'Ceifador', cost: 24, cd: 9, mult: 2.4, range: 104, exec: 1.8, execBoss: 1.35, below: 0.35, hit: 'em meia-lua', desc: 'A foice da morte varre em volta: +80% de dano em inimigos com menos de 35% da vida (+35% em chefes).' },
  dark_summon: { name: 'Invocação Sombria', cost: 28, cd: 16, mult: 0.8, range: 300, dur: 12, tick: 0.9, hit: 'por ataque', desc: 'Invoca por 12 s um espírito das trevas que persegue e ataca os inimigos.' },
  soul_chain: { name: 'Corrente das Almas', cost: 28, cd: 13, mult: 1.2, range: 430, jump: 190, dur: 6, share: 0.35, max: 5, hit: 'ao conectar', desc: 'Liga até 5 inimigos por 6 s: 35% do dano que um sofre é repassado aos outros.' },
  necro_burst: { name: 'Explosão Necromântica', cost: 32, cd: 10, mult: 1.8, perSoul: 0.35, r: 150, maxSouls: 5, hit: 'ao redor (+35% por alma)', desc: 'Consome as almas dos inimigos derrotados (até 5, uma por morte) para explodir em energia da morte.' },
  soul_arrow: { name: 'Flecha da Alma', cost: 16, cd: 5, mult: 2.1, necro: 0.7, hit: 'em linha +70% necromântico', desc: 'Atravessa os inimigos como um fantasma. A parte necromântica ignora a armadura.' },
  ghost_step: { name: 'Passo Fantasma', cost: 18, cd: 9, mult: 1.3, r: 75, range: 160, hit: 'na explosão da imagem', desc: 'Teleporte curto (não atravessa paredes). A imagem espectral que fica para trás explode logo depois.' },
  spirit_rain: { name: 'Chuva dos Espíritos', cost: 30, cd: 12, mult: 0.6, r: 105, range: 380, dur: 2.5, tick: 0.25, hit: 'por impacto', desc: 'Flechas espirituais caem sobre a área do alvo por 2,5 s.' },
  // ---------------------------------------------------------------- ANÃO — runas, engenharia e contra-ataques
  rune_hammer: { name: 'Martelo Rúnico', cost: 15, cd: 5, mult: 1.9, burst: 1.3, range: 84, r: 92, hit: '+130% na runa', desc: 'Martelada que grava uma runa no chão; logo depois, a runa libera sua energia em área.' },
  forge_shield: { name: 'Escudo de Forja', cost: 22, cd: 17, dur: 7, dr: 0.45, desc: 'Placas incandescentes giram ao redor por 7 s: −45% de dano recebido e nenhum empurrão.' },
  steel_counter: { name: 'Contra-ataque de Aço', cost: 20, cd: 12, mult: 1.8, r: 95, dur: 3, block: 0.6, hits: 3, hit: 'por golpe bloqueado', desc: 'Guarda por 3 s: bloqueia 60% dos próximos 3 golpes e devolve cada um em área.' },
  rune_bomb: { name: 'Runa Explosiva', cost: 22, cd: 6, mult: 2.8, r: 100, range: 330, dur: 6, max: 3, hit: 'em área', desc: 'Inscreve uma runa no chão que explode quando um inimigo pisa ou depois de 6 s. Até 3 ativas.' },
  stone_golem: { name: 'Golem de Pedra', cost: 34, cd: 22, mult: 1.2, range: 260, dur: 15, tick: 1.2, share: 0.2, hit: 'por soco', desc: 'Um pequeno guardião luta ao seu lado por 15 s e reduz em 20% o dano que você recebe perto dele.' },
  arcane_forge: { name: 'Forja Arcana', cost: 30, cd: 18, r: 125, dur: 8, dmgUp: 0.25, dr: 0.15, weak: 0.25, desc: 'Círculo rúnico por 8 s: dentro dele você ganha +25% de dano e −15% de dano recebido; os inimigos ficam lentos e 25% mais fracos.' },
  piercing_bolt: { name: 'Besta Perfurante', cost: 16, cd: 4.5, mult: 2.8, hit: 'em linha', desc: 'Virote de aço em altíssima velocidade: atravessa vários inimigos.' },
  rune_mine: { name: 'Mina Rúnica', cost: 22, cd: 7, mult: 2.7, r: 95, range: 60, dur: 20, max: 3, hit: 'em área', desc: 'Planta uma mina aos seus pés que explode quando um inimigo chega perto. Até 3 ativas por 20 s.' },
  turret: { name: 'Torreta de Engenharia', cost: 30, cd: 20, mult: 0.5, range: 300, dur: 10, tick: 0.45, hit: 'por disparo', desc: 'Monta por 10 s uma torreta que atira sozinha no inimigo mais próximo.' },
  // ---------------------------------------------------------------- VIKING — fúria, execução e poder de batalha
  berserk_cut: { name: 'Corte Berserker', cost: 16, cd: 4, mult: 1.6, range: 88, hits: 2, hit: '× 2 cortes', desc: 'Dois cortes cruzados em sequência, com toda a força.' },
  valhalla_cry: { name: 'Grito de Valhalla', cost: 22, cd: 18, dur: 7, dmgUp: 0.3, aspdUp: 0.25, desc: 'Brado de guerra por 7 s: +30% de dano e +25% de velocidade de ataque.' },
  nordic_execution: { name: 'Execução Nórdica', cost: 24, cd: 9, mult: 2.7, r: 60, reach: 48, exec: 1.9, execBoss: 1.4, below: 0.4, hit: 'à frente', desc: 'Machado pesado que cai sobre o alvo: +90% de dano em inimigos com menos de 40% da vida (+40% em chefes).' },
  ancestral_ray: { name: 'Raio Ancestral', cost: 20, cd: 4, mult: 2.1, range: 430, jump: 180, max: 4, hit: '(menos a cada salto)', desc: 'Os antigos respondem com um raio que cai do céu e salta entre até 4 inimigos.' },
  rune_storm: { name: 'Tempestade Rúnica', cost: 32, cd: 13, mult: 0.55, r: 125, range: 380, dur: 4, tick: 0.4, hit: 'a cada 0,4 s', desc: 'Nuvem de tempestade que castiga a área do alvo com raios por 4 s.' },
  ancient_fury: { name: 'Fúria dos Antigos', cost: 30, cd: 17, mult: 2, r: 145, dur: 8, dmgUp: 0.3, hit: 'ao redor', desc: 'Libera energia ancestral em volta e fortalece suas magias em 30% por 8 s.' },
  hunter_arrow: { name: 'Flecha do Caçador', cost: 14, cd: 6, mult: 2.1, mark: 6, hit: 'no alvo', desc: 'Marca a presa por 6 s: ela recebe +20% de dano de todas as fontes.' },
  nordic_harpoon: { name: 'Arpão Nórdico', cost: 18, cd: 8, mult: 2.2, slow: 1.5, hit: 'no alvo', desc: 'Arpão com corda que arrasta o inimigo até você e o deixa lento. Chefes não são puxados.' },
  raven_rain: { name: 'Chuva de Corvos', cost: 28, cd: 11, mult: 0.75, count: 8, hit: 'por corvo (8)', desc: 'Oito corvos espirituais perseguem os inimigos próximos.' },
};

for (const id in COMBO_SKILLS) { COMBO_SKILLS[id].id = id; COMBO_SKILLS[id].icon = 'sk_' + id; }

// combinação → [habilidade 1, habilidade 2, habilidade 3]
export const COMBOS = {
  troll: { warrior: ['seismic_fist', 'war_scar', 'regen_impact'], mage: ['blood_totem', 'thunder_wave', 'vital_transfusion'], archer: ['brutal_arrow', 'thorn_rain', 'wild_hunt'] },
  ogre: { warrior: ['crushing_hammer', 'flesh_wall', 'ogre_quake'], mage: ['rock_skin', 'gravity_orb', 'stone_prison'], archer: ['crusher_shot', 'colossal_trap', 'demolisher'] },
  elf: { warrior: ['spectral_blade', 'soul_guardian', 'reaper'], mage: ['dark_summon', 'soul_chain', 'necro_burst'], archer: ['soul_arrow', 'ghost_step', 'spirit_rain'] },
  dwarf: { warrior: ['rune_hammer', 'forge_shield', 'steel_counter'], mage: ['rune_bomb', 'stone_golem', 'arcane_forge'], archer: ['piercing_bolt', 'rune_mine', 'turret'] },
  viking: { warrior: ['berserk_cut', 'valhalla_cry', 'nordic_execution'], mage: ['ancestral_ray', 'rune_storm', 'ancient_fury'], archer: ['hunter_arrow', 'nordic_harpoon', 'raven_rain'] },
};

export const comboSkillIds = (race, cls) => COMBOS[race][cls];

// texto de dano exibido nas telas, sempre calculado a partir dos números usados no combate
export function skillDamageText(S) { return S.mult ? `${Math.round(S.mult * 100)}% de dano${S.hit ? ' ' + S.hit : ''}` : 'Sem dano direto'; }
