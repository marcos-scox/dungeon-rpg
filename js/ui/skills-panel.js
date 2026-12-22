/**
 * Seção Habilidades da tela Personagem: três habilidades da combinação, habilidade racial e Ultimates da classe.
 */
import { $, esc } from '../core/utils.js';
import { SKILL_LEVELS, skillDamageText } from '../skills/combo-skills.js';
import { ULTIMATES, ULTIMATE_SOURCES, ultimatesOf } from '../skills/ultimates.js';
import { paintIcon } from './icons.js';

const sec = v => v.toFixed(1).replace('.', ',') + ' s';

function card(o) {
  const el = document.createElement('div'); el.className = 'skcard ' + (o.cls || '');
  el.innerHTML = `<div class="sk-ic"><canvas width="96" height="96"></canvas>${o.key ? `<span class="sk-key">${o.key}</span>` : ''}</div><div class="sk-tx"><div class="skn">${esc(o.name)}${o.tag ? ` <span class="sk-tag">${esc(o.tag)}</span>` : ''}</div><div class="skd">${esc(o.desc)}</div>${o.facts ? `<div class="sk-facts">${o.facts.map(([k, v]) => `<span><i>${k}</i> ${esc(v)}</span>`).join('')}</div>` : ''}</div>`;
  paintIcon(el.querySelector('canvas'), o.icon, '#ffffff'); return el;
}

// métodos de UI definidos neste módulo (instalados na classe com mixin())
export const skillsPanelMethods = {
  // barra do jogo e tela Personagem mostram sempre o estado atual das habilidades
  refreshSkills() {
    if (this.g.state === 'play' && this.g.player) { this.setupSkillbar(); this.cache = {}; }
    if (this.g.modal === 'char') this.renderSkills();
  },
  skillFacts(S) {
    const p = this.g.player, f = [['Dano', skillDamageText(S)], ['Mana', String(p.skillCost(S))], ['Recarga', sec(p.skillCd(S))]];
    if (S.dur) f.push(['Duração', sec(S.dur)]); return f;
  },
  renderSkills() {
    const g = this.g, p = g.player, box = $('char-skills'); box.innerHTML = '';
    const head = (t, extra) => { const h = document.createElement('div'); h.className = 'sk-head'; h.innerHTML = `<b>${t}</b>${extra ? `<span class="muted small">${esc(extra)}</span>` : ''}`; box.appendChild(h); };
    head(`${p.R.name} ${p.C.name}`, 'Exclusivas desta combinação');
    p.skillIds.forEach((id, i) => {
      const S = p.skillAt(i), on = p.skillUnlocked(i);
      box.appendChild(card({ icon: S.icon, key: String(i + 1), name: S.name, desc: S.desc, cls: on ? 'on' : 'locked', tag: on ? `Nível ${SKILL_LEVELS[i]}` : `🔒 Libera no nível ${SKILL_LEVELS[i]}`, facts: this.skillFacts(S) }));
    });
    this.renderUltimates(box, head);
    head('Outras ações');
    const A = p.racial; box.appendChild(card({ icon: A.icon, key: 'V', name: A.name, cls: 'on racial', tag: `Racial · ${p.R.name}`, desc: A.desc, facts: [['Mana', 'sem custo'], ['Recarga', sec(A.cd)]] }));
    const B = p.C.attack; box.appendChild(card({ icon: B.icon, key: '', name: B.name, cls: 'on', tag: 'Ataque básico', desc: B.desc }));
  },
  renderUltimates(box, head) {
    const g = this.g, p = g.player, all = ultimatesOf(p.cls), awake = g.ultimatesAwake(), found = all.filter(id => g.ultimateFound(id));
    head('Espaço 4 — Ultimate', `${found.length}/${all.length} descobertas`);
    if (!awake && !found.length) {
      const n = g.progress.bosses.filter(Boolean).length;
      box.appendChild(card({ icon: 'ul_unknown', key: '4', name: 'Ultimate bloqueada', cls: 'locked', tag: `🔒 ${n}/5 masmorras`, desc: 'Derrote os chefes das cinco masmorras principais. Depois disso, a exploração das masmorras passa a esconder Ultimates da sua classe.' })); return;
    }
    if (!p.ultimate) box.appendChild(card({ icon: 'ul_unknown', key: '4', name: 'Nenhuma Ultimate equipada', cls: 'locked', desc: 'Encontre a primeira seguindo as pistas abaixo. As Ultimates só funcionam nas masmorras.' }));
    for (const id of found.sort((a, b) => (b === p.ultimate) - (a === p.ultimate))) {
      const U = ULTIMATES[id], eq = id === p.ultimate;
      const el = card({ icon: U.icon, key: eq ? '4' : '', name: U.name, cls: 'ult ' + (eq ? 'on equipped' : 'on'), tag: eq ? 'Equipada' : 'Descoberta', desc: U.desc, facts: this.skillFacts(U) });
      if (!eq) { const b = document.createElement('button'); b.className = 'btn xs sk-equip'; b.textContent = 'Equipar'; b.dataset.ult = id; b.setAttribute('aria-label', 'Equipar ' + U.name); b.addEventListener('click', () => g.equipUltimate(id)); el.querySelector('.sk-tx').appendChild(b); }
      box.appendChild(el);
    }
    for (const id of all) if (!g.ultimateFound(id)) { const s = ULTIMATE_SOURCES[ULTIMATES[id].source]; box.appendChild(card({ icon: 'ul_unknown', key: '', name: 'Ultimate não descoberta', cls: 'unknown', tag: s.name, desc: awake ? g.ultimateHint(id) : 'Conclua as cinco masmorras para começar a busca.' })); }
  },
};
