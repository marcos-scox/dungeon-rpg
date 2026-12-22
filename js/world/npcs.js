/**
 * NPCs com diálogo: personagens parados no mapa que conversam com o herói.
 *
 * Mapa aberto (Sobrevivência): quatro moradores na Encruzilhada (mercadora de runas, cronista,
 * ferreiro e sentinela) e um vigia perto de cada santuário. Masmorras: um explorador ferido
 * no primeiro andar de cada masmorra, com dicas sobre o chefe.
 *
 * Cada diálogo é um conjunto de nós { text, options }; uma opção pode ir para outro nó (go),
 * executar uma ação (action) ou encerrar a conversa (end). Textos podem ser funções do jogo.
 */
import { BOSSES } from '../combat/bosses.js';
import { REALM_POWER_INFO } from '../combat/realm-powers.js';
import { dist, fmt } from '../core/utils.js';
import { DUNGEONS } from '../dungeon/dungeons.js';
import { RARITY } from '../inventory/items.js';
import { drawHero } from '../render/hero-sprite.js';
import { REALM_BOSSES } from './realm-bosses.js';
import { REALMS } from './world-data.js';

const NPC_RUNE_RATE = 0.8;   // a mercadora paga 80% do valor; o Mercado de Umbra paga o valor cheio

export class Npc {
  constructor(def, x, y) {
    Object.assign(this, def); this.x = x; this.y = y; this.r = 12; this.aim = Math.PI / 2; this.talked = false; this.t = Math.random() * 10;
  }
  update(dt, p) {
    this.t += dt;
    const d = dist(this.x, this.y, p.x, p.y);
    this.aim = d < 140 ? Math.atan2(p.y - this.y, p.x - this.x) : Math.PI / 2;
  }
  draw(g) {
    g.save(); g.translate(this.x, this.y);
    const glow = 0.25 + Math.sin(this.t * 2.5) * 0.1;
    g.strokeStyle = `rgba(255,226,150,${glow})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, 11, 14, 5, 0, 0, Math.PI * 2); g.stroke();
    drawHero(g, this.cls, { t: this.t, aim: this.aim, swing: -1, race: this.race, look: this.look || null, weapon: this.weapon || null });
    g.restore();
    const top = this.y - 44;
    g.save(); g.textAlign = 'center'; g.lineJoin = 'round';
    g.font = 'bold 10px Georgia,"Times New Roman",serif'; g.strokeStyle = 'rgba(0,0,0,.85)'; g.lineWidth = 3;
    g.strokeText(this.name, this.x, top); g.fillStyle = '#ffe2a0'; g.fillText(this.name, this.x, top);
    if (this.title) { g.font = '8px Georgia,serif'; g.strokeText(this.title, this.x, top + 10); g.fillStyle = '#cdbb96'; g.fillText(this.title, this.x, top + 10); }
    if (!this.talked) {   // balão "…" até a primeira conversa
      const by = top - 14 + Math.sin(this.t * 3) * 2;
      g.fillStyle = 'rgba(20,14,10,.85)'; g.strokeStyle = '#ffd27a'; g.lineWidth = 1.2;
      g.beginPath(); g.ellipse(this.x, by, 10, 7, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#ffd27a'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.arc(this.x + i * 4, by, 1.3, 0, Math.PI * 2); g.fill(); }
    }
    g.restore();
  }
}

// ---------------------------------------------------------------- diálogos
const runeLine = g => {
  const s = g.runeSummary(NPC_RUNE_RATE), m = g.runeSummary(1);
  return s.count ? `Você carrega ${s.count} runa(s). Eu pago ◆ ${fmt(s.total)} agora; o Mercado de Umbra, no acampamento, pagaria ◆ ${fmt(m.total)}.` : 'Você não carrega nenhuma runa no momento.';
};
const realmNode = id => {
  const R = REALM_POWER_INFO[id], B = REALM_BOSSES[id];
  return { text: () => `${R.realm} (perigo ${REALMS[id].danger}). As criaturas de lá ${R.powers.join('; ')}. O Guardião é ${B.name}: desafie-o no santuário do reino, e a arena se fecha até um dos dois cair.`,
    options: [{ label: 'Falar de outro reino', go: 'start' }, { label: 'Obrigado, mestre', end: true }] };
};

export const NPC_DEFS = {
  lyra: {
    id: 'lyra', name: 'Lyra', title: 'Mercadora de Runas', race: 'elf', cls: 'mage', look: { skin: null, color: '#16a085', tint: 0.55 }, weapon: { icon: 'orb', rarity: 2 },
    dialog: {
      start: { text: g => `Bem-vindo à Encruzilhada, ${g.player.name}! As criaturas dos quatro reinos carregam runas em vez de ouro. Eu compro aqui mesmo, por 80% do valor. ${runeLine(g)}`,
        options: [
          { label: g => { const s = g.runeSummary(NPC_RUNE_RATE); return s.count ? `Vender minhas runas (◆ ${fmt(s.total)})` : 'Vender runas'; }, action: 'sellRunesNpc' },
          { label: 'Que runas existem?', go: 'kinds' },
          { label: 'Por que o mercado paga mais?', go: 'why' },
          { label: 'Até logo', end: true },
        ] },
      kinds: { text: () => 'Fragmento de Runa vem da Encruzilhada (◆ 8). Runa do Vento, de Altavento (◆ 12). Runa da Maré, de Maréluz (◆ 18). Runa da Pedra, de Velhapedra (◆ 26). Runa do Fogo, de Ignara (◆ 36). E a Runa Ancestral, que só os Guardiões carregam (◆ 250). Valores do Mercado de Umbra.',
        options: [{ label: 'Voltar', go: 'start' }, { label: 'Até logo', end: true }] },
      why: { text: () => 'O mercador do acampamento revende para as guildas de Umbra. Eu fico aqui no meio do perigo, então desconto o risco. Se tiver paciência, guarde as runas e venda no Mercado; se precisar de ouro agora, eu compro.',
        options: [{ label: 'Voltar', go: 'start' }, { label: 'Até logo', end: true }] },
      sold: { text: g => `Negócio fechado! Seu ouro: ◆ ${fmt(g.player.gold)}. Volte quando a mochila pesar de novo.`, options: [{ label: 'Até logo', end: true }] },
      none: { text: () => 'Mochila sem runas. Derrote as criaturas dos reinos e elas deixam runas no chão; o seu herói as puxa ao passar perto.', options: [{ label: 'Voltar', go: 'start' }, { label: 'Até logo', end: true }] },
    },
  },
  orin: {
    id: 'orin', name: 'Mestre Orin', title: 'Cronista dos Reinos', race: 'dwarf', cls: 'mage', look: { skin: null, color: '#8e44ad', tint: 0.5 }, weapon: { icon: 'staff', rarity: 3 },
    dialog: {
      start: { text: () => 'Quatro reinos cercam esta praça, e cada um molda as suas criaturas. Elas não atacam só com garras: usam o poder do reino. Sobre qual você quer ouvir?',
        options: [{ label: 'Altavento (vento)', go: 'air' }, { label: 'Maréluz (água)', go: 'water' }, { label: 'Velhapedra (pedra)', go: 'earth' }, { label: 'Ignara (fogo)', go: 'fire' }, { label: 'Até logo', end: true }] },
      air: realmNode('air'), water: realmNode('water'), earth: realmNode('earth'), fire: realmNode('fire'),
    },
  },
  bram: {
    id: 'bram', name: 'Bram', title: 'Ferreiro', race: 'ogre', cls: 'warrior', look: null, weapon: { icon: 'mace', rarity: 1 },
    dialog: {
      start: { text: g => { const w = g.player.weapon; return w ? `Hum, ${w.name}. ${RARITY[w.rarity].name}, dano base ${w.dmg}. Repare: a arma que você equipa é a que aparece na sua mão, e quanto mais rara, mais ela brilha.` : 'Você está de mãos vazias! Equipe uma arma no Inventário (I) e ela aparece na sua mão.'; },
        options: [{ label: 'Como mudo o meu visual?', go: 'look' }, { label: 'Os monstros estão batendo mais forte?', go: 'crit' }, { label: 'Até logo', end: true }] },
      look: { text: () => 'Abra a tela Personagem (C) e procure Aparência. Lá dá para trocar a skin pelo visual de outra raça e pintar a skin com a cor que quiser, na intensidade que quiser. É só aparência: os atributos não mudam.',
        options: [{ label: 'Voltar', go: 'start' }, { label: 'Até logo', end: true }] },
      crit: { text: () => 'Estão, sim. Os monstros agora acertam golpes críticos com frequência: o dano sobe bastante e aparece CRÍTICO em vermelho. Campeões, Guardiões e criaturas de reinos perigosos critam ainda mais. Armadura e esquiva continuam sendo seus melhores amigos.',
        options: [{ label: 'Voltar', go: 'start' }, { label: 'Até logo', end: true }] },
    },
  },
  kael: {
    id: 'kael', name: 'Sentinela Kael', title: 'Guarda da Encruzilhada', race: 'viking', cls: 'warrior', look: { skin: null, color: '#34495e', tint: 0.45 }, weapon: { icon: 'axe', rarity: 2 },
    dialog: {
      start: { text: g => { const r = g.survivalRun; const left = r ? Object.keys(REALM_BOSSES).filter(k => !r.guardiansDefeated[k]).length : 4; return `Fique atento aos covis, exilado: as criaturas despertam quando você chega perto. Cada reino tem um Guardião no seu santuário; ainda restam ${left} de pé nesta expedição. Derrote um e o santuário dele restaura sua vida e mana.`; },
        options: [{ label: 'Como funciona a luta com o Guardião?', go: 'arena' }, { label: 'Alguma dica para sobreviver?', go: 'tips' }, { label: 'Até logo', end: true }] },
      arena: { text: () => 'Ao desafiar um Guardião, um selo de runas fecha a arena em volta do santuário: ninguém sai até ele cair. Com metade da vida, ele entra em fúria e ataca mais rápido. Áreas vermelhas no chão avisam onde o golpe vai cair.',
        options: [{ label: 'Voltar', go: 'start' }, { label: 'Até logo', end: true }] },
      tips: { text: () => 'Chamas no chão de Ignara cortam a sua cura: saia delas logo. Em Maréluz, a correnteza arrasta e o redemoinho puxa: esquive para fora. Em Velhapedra, cada golem que cai vira cinco pequenos. Em Altavento, fuja dos tornados, que seguem você.',
        options: [{ label: 'Voltar', go: 'start' }, { label: 'Até logo', end: true }] },
    },
  },
};

const WATCHERS = {
  air: { id: 'w-air', name: 'Vigia Ysolde', title: 'Guardiã de Altavento', race: 'elf', cls: 'archer', look: { skin: null, color: '#5dade2', tint: 0.5 }, weapon: { icon: 'bow2', rarity: 2 } },
  water: { id: 'w-water', name: 'Pescadora Mira', title: 'Guardiã de Maréluz', race: 'troll', cls: 'archer', look: { skin: null, color: '#16a085', tint: 0.4 }, weapon: { icon: 'bow', rarity: 1 } },
  earth: { id: 'w-earth', name: 'Minerador Dorn', title: 'Guardião de Velhapedra', race: 'dwarf', cls: 'warrior', look: { skin: null, color: '#a0522d', tint: 0.4 }, weapon: { icon: 'mace', rarity: 2 } },
  fire: { id: 'w-fire', name: 'Peregrina Ashka', title: 'Guardiã de Ignara', race: 'troll', cls: 'mage', look: { skin: null, color: '#c0392b', tint: 0.5 }, weapon: { icon: 'wand', rarity: 3 } },
};
for (const id in WATCHERS) {
  const B = REALM_BOSSES[id], R = REALM_POWER_INFO[id];
  WATCHERS[id].dialog = {
    start: { text: g => g.survivalRun && g.survivalRun.guardiansDefeated[id] ? `${B.name} caiu! O santuário de ${R.realm} está livre: toque nele para restaurar vida e mana.` : `Este é o santuário de ${R.realm}. ${B.name} dorme aqui. Toque no santuário para desafiá-lo; prepare poções antes.`,
      options: [{ label: 'Como ele luta?', go: 'boss' }, { label: 'Até logo', end: true }] },
    boss: { text: () => `${B.name} usa o poder de ${R.realm} em dobro: as criaturas daqui ${R.powers.join('; ')}, e ele faz tudo isso maior e mais rápido, além de chamar lacaios. Com metade da vida, entra em fúria.`,
      options: [{ label: 'Voltar', go: 'start' }, { label: 'Até logo', end: true }] },
  };
}

const BOSS_TIPS = {
  lich: 'Malakar dispara anéis e espirais de ossos e invoca esqueletos. Procure os vãos entre os ossos e derrube os lacaios primeiro.',
  spiderQueen: "Vex'ara salta sobre você e cospe teias que deixam lento. Saia da área vermelha antes que ela caia.",
  warlord: 'Gorbag investe em linha reta. Desvie para o lado: se ele bater na parede, fica atordoado e vulnerável.',
  archdemon: "Baal'zur chove meteoros e se teleporta pela sala. Não fique parado sobre as áreas vermelhas.",
  fallenKing: 'O Cavaleiro Sem Nome faz várias investidas seguidas e solta ondas de choque. Guarde a esquiva para as investidas.',
};

function dungeonScout(di) {
  const D = DUNGEONS[di], boss = D && D.boss ? BOSSES[D.boss] : null;
  return { id: 'scout-' + di, name: 'Explorador Ferido', title: D ? D.name : 'Masmorra', race: 'viking', cls: 'archer', look: { skin: null, color: '#7f8c8d', tint: 0.55 }, weapon: { icon: 'bow', rarity: 0 },
    dialog: {
      start: { text: () => D && D.endless ? 'O Abismo Eterno não tem fundo. A cada 5 andares, um chefe antigo guarda a descida. Eu parei no andar 3... não cometa o mesmo erro.' : `Cuidado... ${D ? D.name : 'esta masmorra'} tem ${D ? D.floors : 3} andares, e no último vive ${boss ? boss.name : 'um chefe'}. Eu não passei do segundo.`,
        options: [{ label: 'Como derroto o chefe?', go: 'boss' }, { label: 'Alguma dica?', go: 'tips' }, { label: 'Descanse, eu sigo daqui', end: true }] },
      boss: { text: () => (boss && BOSS_TIPS[D.boss]) || 'Os chefes do Abismo mudam a cada descida. Observe os avisos vermelhos: eles mostram onde o golpe vai cair.',
        options: [{ label: 'Voltar', go: 'start' }, { label: 'Obrigado', end: true }] },
      tips: { text: () => 'Os monstros agora acertam golpes críticos com mais frequência (aparece CRÍTICO em vermelho). Leve poções, abra os baús e encoste nas paredes rachadas: escondem passagens secretas. Aqui embaixo os monstros ainda deixam ouro, não runas.',
        options: [{ label: 'Voltar', go: 'start' }, { label: 'Obrigado', end: true }] },
    } };
}

// procura um ponto livre perto de (x, y) em espiral, para o NPC não ficar dentro de objetos
function freeSpot(D, x, y) {
  if (!D.collides(x, y, 13)) return { x, y };
  for (let r = 16; r <= 128; r += 16) for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) { const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (!D.collides(px, py, 13)) return { x: px, y: py }; }
  return null;
}

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const npcMethods = {
  setupSurvivalNpcs() {
    const D = this.dungeon; this.npcs = [];
    const c = D.sanctuaries.find(s => s.id === 'crossroads');
    if (c) for (const [id, dx, dy] of [['lyra', -96, -64], ['orin', 96, -64], ['bram', -96, 96], ['kael', 96, 96]]) { const s = freeSpot(D, c.x + dx, c.y + dy); if (s) this.npcs.push(new Npc(NPC_DEFS[id], s.x, s.y)); }
    for (const sh of D.sanctuaries) if (WATCHERS[sh.id]) { const s = freeSpot(D, sh.x - 70, sh.y + 64); if (s) this.npcs.push(new Npc(WATCHERS[sh.id], s.x, s.y)); }
  },
  setupDungeonNpc() {
    this.npcs = [];
    const D = this.dungeon, run = this.run;
    if (!D || !run || run.floor !== 1 || !D.start) return;
    const s = freeSpot(D, D.start.x + 48, D.start.y - 36);
    if (s) this.npcs.push(new Npc(dungeonScout(run.dungeon), s.x, s.y));
  },
  updateNpcs(dt) {
    const p = this.player; if (!this.npcs || !this.npcs.length || !p) return;
    for (const n of this.npcs) {
      n.update(dt, p);
      const d = dist(p.x, p.y, n.x, n.y), rr = n.r + p.r - 2;   // o herói não atravessa o NPC
      if (d < rr && d > 0.01) this.move(p, (p.x - n.x) / d * (rr - d), (p.y - n.y) / d * (rr - d));
    }
  },
  talkTo(npc) {
    if (!npc || !npc.dialog) return;
    npc.talked = true; this.stats.talks = (this.stats.talks || 0) + 1;
    this.sound.play('click'); this.input.releaseAll();
    this.ui.openNpcDialog(npc, 'start');
  },
  // ações disparadas pelas opções do diálogo; devolvem o próximo nó (ou null para manter o atual)
  npcAction(npc, action) {
    if (action === 'sellRunesNpc') {
      const total = this.sellRunes(NPC_RUNE_RATE, null, npc.name);
      return total ? 'sold' : 'none';
    }
    return null;
  },
};
