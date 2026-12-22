/**
 * Criação de personagem: escolha de raça e classe com prévia dos atributos.
 */
import { CLASSES, CLASS_ORDER } from '../character/classes.js';
import { Player } from '../character/player.js';
import { RACES, RACE_ORDER, RACIALS, raceModsText } from '../character/races.js';
import { $, esc } from '../core/utils.js';
import { preloadHeroSprites } from '../render/hero-sprite.js';
import { COMBO_SKILLS, SKILL_LEVELS, comboSkillIds } from '../skills/combo-skills.js';
import { paintIcon } from './icons.js';

// métodos de UI definidos neste módulo (instalados na classe com mixin())
export const creationMethods = {
  showClassSelect(auto) {
    this.hideScreens(); this.buildCreate();
    if (!this.spritePreloadStarted) {
      this.spritePreloadStarted = true;
      preloadHeroSprites(() => { if (!$('scr-class').classList.contains('hidden')) this.buildCreate(); });
    }
    $('class-hint').classList.toggle('hidden', !auto);
    $('scr-class').classList.remove('hidden');
  },
  // ---------------------------------------------------------------- criação de personagem: raça + classe + prévia
  buildCreate() {
    const g = this.g, li = (arr, cls) => arr.map(t => `<li class="${cls}">${esc(t)}</li>`).join('');
    const pick = (kind, id) => { if (kind === 'race') this.selRace = id; else this.selClass = id; g.sound.init(); g.sound.play('click'); this.buildCreate(); };
    const mkCard = (kind, id, html, sel) => {
      const card = document.createElement('div'); card.className = 'panel pcard' + (sel ? ' sel' : ''); card.tabIndex = 0;
      card.setAttribute('role', 'button'); card.setAttribute('aria-pressed', sel ? 'true' : 'false'); card.dataset[kind] = id;
      card.innerHTML = html;
      card.addEventListener('click', () => pick(kind, id));
      card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(kind, id); } });
      return card;
    };
    const rw = $('race-cards'); rw.innerHTML = '';
    for (const id of RACE_ORDER) {
      const r = RACES[id], A = RACIALS[r.racial];
      const card = mkCard('race', id, `<div class="ph"><canvas class="por" width="108" height="108"></canvas><div><div class="pn">${r.name}</div><div class="pr">${raceModsText(r).join(' · ')}</div></div></div>
        <div class="pd">${esc(r.desc)}</div>
        <div class="ab"><canvas width="60" height="60"></canvas><div><b>${A.name}</b> <span class="muted">· recarga ${A.cd} s</span><br>${esc(A.desc)}</div></div>
        <div class="lbl">Vantagens</div><ul>${li(r.pros, 'up')}</ul><div class="lbl">Desvantagens</div><ul>${li(r.cons, 'down')}</ul>`, id === this.selRace);
      rw.appendChild(card);
      this.drawPortrait(card.querySelector('canvas.por'), this.selClass, 0, id);
      paintIcon(card.querySelector('.ab canvas'), A.icon, '#ffffff');
    }
    const cw = $('class-cards'); cw.innerHTML = '';
    for (const id of CLASS_ORDER) {
      const C = CLASSES[id], skills = comboSkillIds(this.selRace, id).map(k => COMBO_SKILLS[k]);   // mudam com a raça escolhida
      const card = mkCard('cls', id, `<div class="ph"><canvas class="por" width="108" height="108"></canvas><div><div class="pn">${C.name}</div><div class="pr">${esc(C.role)}</div></div></div>
        <div class="pd">${esc(C.desc)}</div>
        <div class="lbl">Habilidades com ${RACES[this.selRace].name}</div>${skills.map((S, i) => `<div class="ab"><canvas width="60" height="60" data-icon="${S.icon}"></canvas><div><b>${S.name}</b> <span class="muted">[${i + 1}] · nível ${SKILL_LEVELS[i]}</span></div></div>`).join('')}
        <div class="lbl">Vantagens</div><ul>${li(C.pros, 'up')}</ul><div class="lbl">Desvantagens</div><ul>${li(C.cons, 'down')}</ul>`, id === this.selClass);
      cw.appendChild(card);
      this.drawPortrait(card.querySelector('canvas.por'), id, 0, this.selRace);
      card.querySelectorAll('canvas[data-icon]').forEach(cv => paintIcon(cv, cv.dataset.icon, '#ffffff'));
    }
    this.renderPreview();
  },
  // prévia: atributos efetivos calculados pelo mesmo código do jogo (Player.recalc), comparados com a classe sem raça
  renderPreview() {
    const race = this.selRace, cls = this.selClass, R = RACES[race], C = CLASSES[cls], A = RACIALS[R.racial];
    const p = new Player(this.g, { race, cls, level: 1 });
    const b = new Player(this.g, { race, cls, level: 1 }); b.R = { mods: {} }; b.recalc();
    this.drawPortrait($('pv-portrait'), cls, 0, race);
    $('pv-title').textContent = `${R.name} ${C.name}`; $('cb-title').textContent = `${R.name} ${C.name}`;
    const row = (n, v, bv, f) => { const d = Math.round((v - bv) * (f || 1)); return `<span>${n}</span><span>${f === 100 ? Math.round(v * 100) + '%' : Math.round(v)}${d ? ` <em class="${d > 0 ? 'up' : 'down'}">(${d > 0 ? '+' : ''}${d}${f === 100 ? ' p.p.' : ''})</em>` : ''}</span>`; };
    $('pv-stats').innerHTML = [
      row('Vida', p.maxHp, b.maxHp), row('Mana', p.maxMp, b.maxMp), row('Força', p.str, b.str), row('Defesa', p.def, b.def),
      row('Inteligência', p.int, b.int), row('Agilidade', p.agi, b.agi), row('Armadura', p.armor, b.armor), row('Dano base', p.power, b.power),
      row('Crítico', p.crit, b.crit, 100), row('Velocidade', p.speed, b.speed), row('Resistência', p.res, b.res, 100),
    ].join('');
    const ab = (icon, name, meta, cls2) => `<div class="${cls2 || ''}"><canvas width="48" height="48" data-icon="${icon}"></canvas><span>${name}</span><span class="k">${meta}</span></div>`;
    $('pv-abil').innerHTML = ab(C.attack.icon, C.attack.name, 'ataque básico') + comboSkillIds(race, cls).map((k, i) => ab(COMBO_SKILLS[k].icon, COMBO_SKILLS[k].name, `[${i + 1}] nível ${SKILL_LEVELS[i]}`)).join('') + ab(A.icon, A.name, `[V] racial · ${A.cd} s`, 'rac');
    $('pv-abil').querySelectorAll('canvas[data-icon]').forEach(cv => paintIcon(cv, cv.dataset.icon, '#ffffff'));
  },
};
