// Verifica o sistema de habilidades sem abrir o navegador (Node.js 18+):
//   node tools/check-skills.mjs
// • 15 combinações com 3 habilidades exclusivas cada (45 no total) e 5 Ultimates por classe, uma por forma de descoberta;
// • toda habilidade tem execução (sk_<id>), ícone e números dentro dos limites de equilíbrio;
// • saves antigos ganham o novo formato sem perder nada, e Ultimates de outra classe são recusadas.
import { CLASS_ORDER } from '../js/character/classes.js';
import { RACE_ORDER } from '../js/character/races.js';
import { defaultProgress, defaultStats } from '../js/core/game-state.js';
import { validateSnapshot } from '../js/persistence/validation.js';
import { archerSkills } from '../js/skills/cast-archer.js';
import { mageSkills } from '../js/skills/cast-mage.js';
import { ultimateSkills } from '../js/skills/cast-ultimates.js';
import { warriorSkills } from '../js/skills/cast-warrior.js';
import { COMBOS, COMBO_SKILLS, SKILL_LEVELS } from '../js/skills/combo-skills.js';
import { ULTIMATES, ULTIMATE_SOURCES, ultimatesOf } from '../js/skills/ultimates.js';
import { hasSkillIcon } from '../js/ui/skill-icons.js';

const problems = [], need = (ok, msg) => { if (!ok) problems.push(msg); };
const EXEC = { warrior: warriorSkills, mage: mageSkills, archer: archerSkills };

const used = new Set();
for (const r of RACE_ORDER) for (const c of CLASS_ORDER) {
  const ids = COMBOS[r] && COMBOS[r][c]; need(ids && ids.length === 3, `${r}/${c}: precisa de 3 habilidades`);
  for (const id of ids || []) { need(COMBO_SKILLS[id], `${id}: sem dados`); need(!used.has(id), `${id}: repetida em outra combinação`); used.add(id); need(typeof EXEC[c]['sk_' + id] === 'function', `${id}: sem execução em cast-${c}.js`); }
}
need(used.size === 45 && Object.keys(COMBO_SKILLS).length === 45, `são ${used.size} habilidades em uso; o esperado é 45`);
need(SKILL_LEVELS.join() === '1,10,20', 'níveis de desbloqueio diferentes de 1, 10 e 20');

for (const c of CLASS_ORDER) {
  const ids = ultimatesOf(c); need(ids.length === 5, `${c}: precisa de 5 Ultimates`);
  need(new Set(ids.map(i => ULTIMATES[i].source)).size === 5, `${c}: cada Ultimate deve ter uma forma de descoberta diferente`);
  for (const i of ids) { need(ULTIMATE_SOURCES[ULTIMATES[i].source], `${i}: forma de descoberta desconhecida`); need(typeof ultimateSkills['sk_' + i] === 'function', `${i}: sem execução`); }
}
for (const S of [...Object.values(COMBO_SKILLS), ...Object.values(ULTIMATES)]) {
  const ult = !!S.cls;
  need(S.name && S.desc && hasSkillIcon(S.icon), `${S.id}: nome, descrição ou ícone ausente`);
  need(S.cost > 0 && S.cd >= (ult ? 60 : 3) && S.cd <= 120, `${S.id}: custo ou recarga fora do limite`);
  need(!(S.dr > 0.7), `${S.id}: redução de dano acima de 70%`);
  need(!S.dur || !(S.dr || S.dmgUp) || S.dur < S.cd * 0.65, `${S.id}: efeito poderia ficar ativo o tempo todo`);
  need(!(S.mult > (ult ? 10 : 4)), `${S.id}: dano acima do limite`);
}

// ---- save no formato 5 (quatro recargas, a última era a racial)
const old = { meta: { formatVersion: 5 }, character: { id: 'cteste1', name: 'Antigo', race: 'dwarf', cls: 'archer', level: 14, xp: 30, points: 2, gold: 555, hp: 90, mp: 40, base: { str: 4, def: 4, int: 3, agi: 20 }, skills: { ids: ['pierce', 'rain', 'snipe'], racial: 'stoneskin', cooldowns: [1, 2, 3, 15] }, buffs: { fury: 0 } },
  inventory: { bag: [], equip: {} }, progress: Object.assign(defaultProgress(), { bosses: [true, true, false, false, false], unlocked: 2, quests: {}, stats: defaultStats() }), world: { run: null, location: { area: 'camp' }, worldSeed: 7 }, achievements: { unlocked: [] }, settings: { sfx: true, music: true }, atlas: { floors: {} } };
delete old.progress.ultimates;
const a = validateSnapshot(old); need(a.ok, 'save antigo recusado: ' + (a.errors || []).join('; '));
if (a.ok) {
  const ch = a.data.character; need(ch.level === 14 && ch.gold === 555 && ch.xp === 30 && ch.points === 2, 'save antigo perdeu nível, ouro ou pontos');
  need(ch.skills.ids.join() === COMBOS.dwarf.archer.join() && ch.skills.unlocked.join() === 'true,true,false', 'habilidades erradas no save antigo');
  need(ch.skills.cooldowns.join() === '1,2,3,0,15', 'recarga racial não foi movida para o novo espaço'); need(a.data.progress.bosses.join() === 'true,true,false,false,false', 'progresso das masmorras alterado');
}
const neu = JSON.parse(JSON.stringify(old)); neu.character.skills = { ultimate: 'meteor_rain', cooldowns: [0, 0, 0, 70, 5] }; neu.progress.ultimates = { found: [{ id: 'meteor_rain', at: 1 }, { id: 'horizon_shot', at: 2, via: 'x' }, { id: 'horizon_shot', at: 3 }, { id: 'nada' }], fragments: 5 };
const b = validateSnapshot(neu); need(b.ok && b.data.progress.ultimates.found.map(u => u.id).join() === 'horizon_shot', 'validação aceitou Ultimate de outra classe, repetida ou desconhecida');
need(b.ok && b.data.character.skills.ultimate === 'horizon_shot' && b.data.progress.ultimates.fragments === 5 && b.data.character.skills.cooldowns.join() === '0,0,0,70,5', 'Ultimate equipada, fragmentos ou recargas não foram preservados');

if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
console.log('Tudo certo: 45 habilidades exclusivas, 15 Ultimates, execuções, ícones, limites de equilíbrio e migração de saves antigos.');
