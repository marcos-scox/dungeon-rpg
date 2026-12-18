/**
 * Equipar, desequipar e usar itens (com nível necessário e restrição de classe).
 */
import { CLASSES } from '../character/classes.js';
import { CONSUMABLE } from './items.js';

// métodos de Player definidos neste módulo (instalados na classe com mixin())
export const equipmentMethods = {
  useItem(item) {
    const g = this.g;
    if (!item || item.kind !== 'consumable') return false;
    if (CONSUMABLE[item.id] && CONSUMABLE[item.id].rune) { g.toast('Runas não podem ser usadas: venda-as no Mercado de Umbra (acampamento) ou para Lyra, na Encruzilhada.'); return false; }
    switch (item.id) {
      case 'hp_potion': if (this.hp >= this.maxHp) { g.toast('Sua vida já está cheia'); return false; } this.heal(this.maxHp * 0.45); g.sound.play('potion'); break;
      case 'mp_potion': {
        if (this.mp >= this.maxMp) { g.toast('Sua mana já está cheia'); return false; }
        const n = Math.min(this.maxMp - this.mp, this.maxMp * 0.55); this.mp += n; g.addText(this.x, this.y - 24, '+' + Math.round(n), '#7fb0ff', 13); g.sound.play('potion'); break;
      }
      case 'fury_elixir': this.buffs.fury = 40; g.toast('Fúria ativada por 40 s!', 'good'); g.sound.play('potion'); break;
      case 'tome': this.points++; g.toast('+1 ponto de atributo', 'good'); g.sound.play('levelup'); break;
      case 'reveal_scroll': if (g.state !== 'play') { g.toast('Use dentro de uma masmorra', 'warn'); return false; } g.dungeon.revealAll(); g.mmDirty = true; g.toast('O mapa do andar foi revelado', 'good'); g.sound.play('teleport'); break;
      case 'return_scroll': if (g.state !== 'play') { g.toast('Use dentro de uma masmorra', 'warn'); return false; } break;
      default: return false;
    }
    this.bag.consume(item);
    if (item.id === 'return_scroll') g.returnToCamp(true, 'Você leu o Pergaminho de Retorno.');
    return true;
  },
  equipItem(item) {
    if (!item || item.kind !== 'equip') return false;
    if (item.slot === 'weapon' && item.cls !== this.cls) { this.g.toast(`Somente ${CLASSES[item.cls].name}s podem usar esta arma`, 'warn'); this.g.sound.play('error'); return false; }
    if (item.req && item.req > this.level) { this.g.toast(`Requer nível ${item.req} para equipar (você está no nível ${this.level}).`, 'warn'); this.g.sound.play('error'); return false; }
    const old = this.equip[item.slot];
    this.bag.remove(item); this.equip[item.slot] = item; if (old) this.bag.items.push(old);
    this.recalc(); this.g.sound.play('equip'); return true;
  },
  unequip(slot) {
    const it = this.equip[slot]; if (!it) return false;
    if (this.bag.full()) { this.g.toast('Mochila cheia', 'warn'); return false; }
    this.equip[slot] = null; this.bag.items.push(it); this.recalc(); this.g.sound.play('equip'); return true;
  },
};
