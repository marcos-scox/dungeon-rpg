/* Poderes declarativos exclusivos das variantes do Modo Sobrevivência. */
export const SURVIVAL_ABILITIES = {
  air: [
    { id: 'air-gust', name: 'Rajada', cooldown: 4.8, kind: 'line', color: '#9cecff', damage: 1.1 },
    { id: 'air-blades', name: 'Lâminas de vento', cooldown: 6.2, kind: 'ring', color: '#63d9ff', damage: .8 },
    { id: 'air-dive', name: 'Mergulho', cooldown: 7.5, kind: 'aimed', color: '#d5f8ff', damage: 1.35 },
    { id: 'air-vortex', name: 'Vórtice', cooldown: 9, kind: 'circle', color: '#7de9ff', damage: 1.2 },
  ],
  water: [
    { id: 'water-surge', name: 'Onda crescente', cooldown: 5, kind: 'circle', color: '#66e7dc', damage: 1.0 },
    { id: 'water-bubble', name: 'Bolha abissal', cooldown: 6.5, kind: 'aimed', color: '#a8fff3', damage: 1.15 },
    { id: 'water-frost', name: 'Geada de maré', cooldown: 8, kind: 'ring', color: '#8de9ff', damage: .75 },
    { id: 'water-maelstrom', name: 'Redemoinho', cooldown: 10, kind: 'circle', color: '#3ac4d1', damage: 1.4 },
  ],
  earth: [
    { id: 'earth-spikes', name: 'Espinhos rúnicos', cooldown: 5.8, kind: 'aimed', color: '#e7c17b', damage: 1.25 },
    { id: 'earth-quake', name: 'Tremor', cooldown: 7, kind: 'circle', color: '#c49355', damage: 1.3 },
    { id: 'earth-ward', name: 'Muralha', cooldown: 8.5, kind: 'ring', color: '#f1d29b', damage: .7 },
    { id: 'earth-crush', name: 'Esmagamento', cooldown: 9.5, kind: 'circle', color: '#b87840', damage: 1.55 },
  ],
  fire: [
    { id: 'fire-bolt', name: 'Brasa arcana', cooldown: 4.5, kind: 'aimed', color: '#ffcf68', damage: 1.2 },
    { id: 'fire-burst', name: 'Explosão ígnea', cooldown: 6.2, kind: 'circle', color: '#ff713d', damage: 1.35 },
    { id: 'fire-rain', name: 'Chuva de brasas', cooldown: 8.5, kind: 'ring', color: '#ff9d42', damage: .95 },
    { id: 'fire-meteor', name: 'Meteoro', cooldown: 11, kind: 'circle', color: '#ff4a1a', damage: 1.8 },
  ],
};

export function abilityFor(realm, index = 0) {
  const pool = SURVIVAL_ABILITIES[realm];
  return pool ? pool[Math.abs(index) % pool.length] : null;
}

export function updateSurvivalAbility(enemy, dt) {
  const a = enemy.survivalAbility, g = enemy.g, p = g.player;
  if (!a || !p || p.dead || !enemy.alerted || enemy.dead) return false;
  enemy.abilityCd = Math.max(0, (enemy.abilityCd || a.cooldown * .5) - dt);
  if (enemy.abilityCd > 0 || Math.hypot(p.x - enemy.x, p.y - enemy.y) > 300 || !g.dungeon.los(enemy.x, enemy.y, p.x, p.y)) return false;
  enemy.abilityCd = a.cooldown * (0.85 + Math.random() * .3);
  const angle = Math.atan2(p.y - enemy.y, p.x - enemy.x), R = 66 + enemy.r * 1.2;
  g.telegraph({ kind: a.kind === 'line' || a.kind === 'aimed' ? 'line' : 'circle', x: a.kind === 'circle' ? p.x : enemy.x, y: a.kind === 'circle' ? p.y : enemy.y, a: angle, len: 260, w: 22, r: R, t: .65, color: a.color, follow: a.kind === 'circle' ? null : enemy, onEnd: () => {
    if (enemy.dead || p.dead) return;
    if (a.kind === 'ring') { for (let i = 0; i < 8; i++) g.enemyShot(enemy.x, enemy.y, i * Math.PI / 4, 170, enemy.dmg * a.damage * .42, 'efire'); }
    else if (a.kind === 'circle') { g.explosionFx(p.x, p.y, R, a.color); if (Math.hypot(p.x - enemy.x, p.y - enemy.y) < 320) g.damagePlayer(enemy.dmg * a.damage, enemy, { knock: 120, ang: angle }); }
    else { g.enemyShot(enemy.x, enemy.y - 6, angle, 280, enemy.dmg * a.damage, 'efire'); }
  } });
  g.addText(enemy.x, enemy.y - enemy.def.h - 14, a.name, a.color, 10);
  g.sound.play('eshot'); return true;
}
