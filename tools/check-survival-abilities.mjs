// Verificações rápidas das regras declarativas do Bloco 3.
import { SURVIVAL_ABILITIES } from '../js/combat/enemy-abilities.js';
import { readFileSync } from 'node:fs';
const realms = ['air', 'water', 'earth', 'fire'];
for (const realm of realms) {
  const list = SURVIVAL_ABILITIES[realm];
  if (!Array.isArray(list) || list.length !== 4 || new Set(list.map(a => a.id)).size !== 4) throw new Error(`Poderes inválidos em ${realm}`);
  if (list.some(a => !a.name || !a.kind || !(a.cooldown > 0) || !a.color)) throw new Error(`Poder declarativo incompleto em ${realm}`);
}
const source = readFileSync(new URL('../js/world/survival.js', import.meta.url), 'utf8');
for (const pattern of ['ring', 'aimed', 'spiral', 'summon', 'slam', 'shockwave', 'charge', 'leap', 'meteors', 'teleport', 'dash']) if (!source.includes(`'${pattern}`)) throw new Error(`Padrão de Guardião ausente: ${pattern}`);
if (source.includes('this.boss =') || source.includes('onBossDefeated')) throw new Error('Guardião tocou no chefe global');
console.log('Poderes: 16 declarações (4 por reino); Guardiões: padrões e isolamento global validados.');
