/**
 * Saque: ouro e itens deixados por inimigos, baús e chefes, e coleta no chão.
 */
import { TAU, chance, dist, pick, rand, randi } from '../core/utils.js';
import { CONSUMABLE, RUNE_BY_REALM, isRune, makeConsumable, makeEquipment, rollRarity } from './items.js';
import { SURVIVAL_CONFIG } from '../world/world-data.js';

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const lootMethods = {
  quickPotion(id) {
    if (!this.canAct()) return;
    const it = this.player.bag.find(id);
    if (!it) { this.toast('Você não tem ' + CONSUMABLE[id].name, 'warn'); this.sound.play('error'); return; }
    if (this.player.useItem(it)) this.save('inventory');
  },
  // ------------------------------------------------------------ loot
  pickSpecial() { return pick(['return_scroll', 'return_scroll', 'fury_elixir', 'fury_elixir', 'reveal_scroll', 'reveal_scroll', 'tome']); },
  dropLoot(x, y, src) {
    const d = src.danger, p = this.player;
    const realmBonus = this.mode === 'survival' && Number.isFinite(src.realmDanger) ? 1 + Math.max(0, src.realmDanger) * SURVIVAL_CONFIG.lootPerRealmDanger : 1;
    const gm = (1 + 0.3 * (d - 1)) * realmBonus, items = [];
    const eq = (bonus, slot, cls) => items.push(makeEquipment(d + randi(-1, 1), rollRarity(d, bonus), slot || null, cls || (chance(0.65) ? p.cls : null)));
    const gold = (a, b) => this.spawnGold(x, y, Math.max(1, Math.round(rand(a, b) * gm)));
    const potion = () => makeConsumable(chance(0.62) ? 'hp_potion' : 'mp_potion');
    // mapa aberto (Sobrevivência): os monstros deixam runas do próprio reino no lugar de ouro; nas masmorras, ouro
    const openWorld = this.mode === 'survival' && this.dungeon && this.dungeon.isOpenWorld;
    const runeId = RUNE_BY_REALM[src.realm] || 'rune_shard';
    const runes = n => { if (n > 0) items.push(makeConsumable(runeId, Math.min(CONSUMABLE[runeId].stack, n))); };
    switch (src.kind) {
      case 'enemy': case 'elite': {
        const el = src.kind === 'elite', G = src.def.gold;
        if (openWorld) { if (chance(el ? 1 : 0.8)) runes(el ? randi(2, 3) + (src.champion ? 2 : 0) : (src.mini ? (chance(0.35) ? 1 : 0) : 1)); }
        else if (chance(el ? 1 : 0.65)) gold(G[0] * (el ? 3 : 1), G[1] * (el ? 3 : 1));
        if (chance(el ? 0.35 : 0.1)) items.push(potion());
        if (chance(el ? 0.6 : 0.09)) eq(el ? 1 : 0);
        if (chance(el ? 0.08 : 0.015)) items.push(makeConsumable(this.pickSpecial()));
        break;
      }
      case 'chest':
        gold(12, 30); if (chance(0.55)) items.push(potion()); if (chance(0.5)) eq(0.4); if (chance(0.12)) items.push(makeConsumable(this.pickSpecial()));
        break;
      case 'ornate':
        gold(30, 60); gold(10, 25); items.push(potion()); eq(1.5); if (chance(0.5)) eq(1.8, 'weapon', p.cls);
        if (chance(0.3)) items.push(makeConsumable(this.pickSpecial())); if (chance(0.1)) items.push(makeConsumable('tome'));
        break;
      case 'realmBoss': {   // Guardião de reino: muitas runas, Runa Ancestral e equipamentos de chefe
        runes(randi(8, 12)); items.push(makeConsumable('rune_ancient', chance(0.5) ? 2 : 1));
        items.push(makeEquipment(d + 1, Math.max(2, rollRarity(d, 3)), 'weapon', p.cls));
        eq(2.2); eq(2.2);
        items.push(makeConsumable('hp_potion', 2)); items.push(makeConsumable('mp_potion'));
        if (chance(0.6)) items.push(makeConsumable('tome'));
        break;
      }
      case 'boss': {
        const G = src.def.gold; for (let i = 0; i < 6; i++) gold(G[0] / 6, G[1] / 6);
        items.push(makeEquipment(d + 1, Math.max(2, rollRarity(d, 3)), 'weapon', p.cls));
        eq(2.5); eq(2.5);
        items.push(makeConsumable('hp_potion', 2)); items.push(makeConsumable('mp_potion'));
        if (chance(0.6)) items.push(makeConsumable('tome'));
        items.push(makeConsumable(this.pickSpecial()));
        break;
      }
    }
    for (const it of items) this.spawnItem(x, y, it);
  },
  spawnGold(x, y, n) { const a = rand(0, TAU), s = rand(40, 140); this.drops.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, gold: n, t: 0 }); },
  spawnItem(x, y, it) { const a = rand(0, TAU), s = rand(50, 150); this.drops.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, item: it, t: 0 }); if (it.rarity >= 3) this.sound.play('rare'); },
  updateDrops(dt) {
    const p = this.player, D = this.dungeon;
    for (const d of this.drops) {
      d.t += dt;
      if (d.vx || d.vy) {
        const nx = d.x + d.vx * dt, ny = d.y + d.vy * dt;
        if (!D.solidAt(nx, d.y)) d.x = nx; else d.vx *= -0.4;
        if (!D.solidAt(d.x, ny)) d.y = ny; else d.vy *= -0.4;
        const f = Math.max(0, 1 - dt * 5); d.vx *= f; d.vy *= f;
        if (Math.abs(d.vx) + Math.abs(d.vy) < 2) d.vx = d.vy = 0;
      }
      if (d.t < 0.45 || p.dead) continue;
      const dd = dist(d.x, d.y, p.x, p.y);
      if (d.gold || (isRune(d.item) && !d.warned)) {   // ouro e runas são puxados até o herói
        if (dd < 90 && D.los(d.x, d.y, p.x, p.y)) { const k = Math.min(1, dt * (8 + (90 - dd) / 6)); d.x += (p.x - d.x) * k; d.y += (p.y - d.y) * k; }
      }
      if (d.gold) {
        if (dd < 16) { p.gold += d.gold; this.stats.gold += d.gold; d.dead = true; this.addText(p.x, p.y - 30, '+' + d.gold + ' ◆', '#ffd24a', 12); this.sound.play('coin'); this.save('loot'); }
      } else if (dd < 24) {
        const qty = d.item.qty, rune = isRune(d.item);
        if (p.bag.add(d.item)) {
          d.dead = true; this.sound.play(d.item.rarity >= 2 ? 'rare' : 'pickup'); this.save('loot');
          if (rune) { this.addText(p.x, p.y - 30, `+${qty} ${CONSUMABLE[d.item.id].name}`, '#9fe8ff', 11); this.stats.runes = (this.stats.runes || 0) + qty; if (d.item.id === 'rune_ancient') this.toastItem(Object.assign({}, d.item, { qty })); }
          else this.toastItem(d.item);
        }
        else if (!d.warned || this.time - d.warned > 3) {
          d.warned = this.time; const over = p.bag.over();
          this.toast(over ? `Mochila acima da capacidade (${p.bag.items.length}/${p.bag.size}). Libere espaço para coletar.` : `Mochila cheia (${p.bag.items.length}/${p.bag.size})! Venda ou descarte itens.`, 'warn');
          this.addText(d.x, d.y - 22, 'Mochila cheia', '#ff7a6a', 12); this.sound.play('error');
        }
      }
    }
    if (this.drops.some(d => d.dead)) this.drops = this.drops.filter(d => !d.dead);
  },
};
