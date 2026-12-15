/**
 * HUD durante a exploração: barras, habilidades, recargas, efeitos ativos e barra do chefe.
 */
import { xpForLevel } from '../character/attributes.js';
import { SKILLS } from '../character/skills.js';
import { $, clamp, fmt, fmtTime } from '../core/utils.js';
import { survivalRealmMultiplier } from '../world/world-data.js';
import { paintIcon } from './icons.js';

// métodos de UI definidos neste módulo (instalados na classe com mixin())
export const hudMethods = {
  // ---------------------------------------------------------------- jogo
  showGame() {
    this.hideScreens(); this.closeModal(true);
    $('hud').classList.remove('hidden'); $('touch').classList.remove('hidden');
    this.setupSkillbar(); this.cache = {};
    const g = this.g, p = g.player;
    this.drawPortrait($('portrait'), p.cls, 0, p.race);
    $('hud-name').textContent = p.name; $('hud-class').textContent = `${p.R.name} ${p.C.name}`;
    $('loc-name').textContent = g.mode === 'survival' ? g.dungeon.realm(Math.floor(p.x / 32), Math.floor(p.y / 32)).name : g.def.name;
    $('loc-floor').textContent = g.mode === 'survival' ? 'Mundo aberto · Explore os reinos' : ((g.def.endless ? `Andar ${g.run.floor}` : `Andar ${g.run.floor}/${g.def.floors}`) + ` · Perigo ${g.danger}`);
    $('survival-hud').classList.toggle('hidden', g.mode !== 'survival');
    this.bossBar(null);
  },
  setupSkillbar() {
    const g = this.g, p = g.player, C = p.C, bar = $('skillbar'); bar.innerHTML = '';
    this.skillEls = [];
    const sep = () => { const s = document.createElement('div'); s.className = 'sep'; bar.appendChild(s); };
    const mkSkill = (icon, key, cost, onDown, extra, title) => {
      const d = document.createElement('div'); d.className = 'skill' + (extra ? ' ' + extra : ''); d.title = title || '';
      d.innerHTML = `<canvas width="96" height="96"></canvas><div class="cd"></div><div class="cdt"></div><span class="key">${key}</span>${cost != null ? `<span class="cost">${cost}</span>` : ''}<span class="count"></span>`;
      paintIcon(d.querySelector('canvas'), icon, '#ffffff');
      d.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); g.sound.init(); onDown(); });
      bar.appendChild(d); return d;
    };
    mkSkill(C.attack.icon, 'Clique', null, () => { if (g.canAct() && p.atkT <= 0) p.attack('button'); }, 'attack', `${C.attack.name} — ${C.attack.desc}`);
    sep();
    C.skills.forEach((id, i) => {
      const S = SKILLS[id], el = mkSkill(S.icon, String(i + 1), S.cost, () => g.castSkill(i, 'button'), '', `${S.name} — ${S.desc} (Mana ${S.cost}, recarga ${S.cd}s)`);
      el.id = 'sk-' + i;
      this.skillEls.push({ root: el, cd: el.querySelector('.cd'), cdt: el.querySelector('.cdt'), i, S });
    });
    const A = p.racial, RS = { cd: A.cd, cost: 0, name: A.name };
    const rel = mkSkill(A.icon, '4', null, () => g.castRacial('button'), 'racial', `${A.name} (habilidade racial: ${p.R.name}) — ${A.desc} (recarga ${A.cd}s)`);
    rel.id = 'sk-3'; this.skillEls.push({ root: rel, cd: rel.querySelector('.cd'), cdt: rel.querySelector('.cdt'), i: 3, S: RS, racial: true });
    sep();
    this.dodgeEl = mkSkill('dodge', 'Shift', null, () => g.dodge(), '', 'Esquiva — fica invulnerável por um instante');
    this.hpEl = mkSkill('potion_hp', 'Q', null, () => g.quickPotion('hp_potion'), '', 'Poção de Vida');
    this.mpEl = mkSkill('potion_mp', 'R', null, () => g.quickPotion('mp_potion'), '', 'Poção de Mana');
    paintIcon($('tb-attack').querySelector('canvas'), C.attack.icon, '#ffffff');
    C.skills.forEach((id, i) => { const b = $('tb-s' + (i + 1)); paintIcon(b.querySelector('canvas'), SKILLS[id].icon, '#ffffff'); this.skillEls.push({ root: b, cd: b.querySelector('.cd'), cdt: b.querySelector('.cdt'), i, S: SKILLS[id] }); });
    { const b = $('tb-s4'); paintIcon(b.querySelector('canvas'), A.icon, '#ffffff'); this.skillEls.push({ root: b, cd: b.querySelector('.cd'), cdt: b.querySelector('.cdt'), i: 3, S: RS, racial: true }); }
    paintIcon($('tb-dodge').querySelector('canvas'), 'dodge', '#ffffff');
    paintIcon($('tb-hp').querySelector('canvas'), 'potion_hp', '#ffffff');
    paintIcon($('tb-mp').querySelector('canvas'), 'potion_mp', '#ffffff');
  },
  bossBar(b) {
    this.boss = b;
    if (b) { this.el['boss-name'].textContent = b.name; this.el['boss-bar'].classList.remove('hidden'); }
    else this.el['boss-bar'].classList.add('hidden');
  },
  update() {
    const g = this.g;
    if (g.state !== 'play' || !g.player) return;
    const p = g.player, c = this.cache, E = this.el;
    const set = (key, el, prop, val) => { if (c[key] === val) return; c[key] = val; if (prop === 'text') el.textContent = val; else if (prop === 'html') el.innerHTML = val; else el.style[prop] = val; };
    const tog = (key, el, cls, on) => { if (c[key] === on) return; c[key] = on; el.classList.toggle(cls, on); };
    set('hpw', E['hp-fill'], 'transform', `scaleX(${clamp(p.hp / p.maxHp, 0, 1).toFixed(3)})`);
    set('hpt', E['hp-text'], 'text', `${Math.max(0, Math.ceil(p.hp))} / ${p.maxHp}`);
    set('mpw', E['mp-fill'], 'transform', `scaleX(${clamp(p.mp / p.maxMp, 0, 1).toFixed(3)})`);
    set('mpt', E['mp-text'], 'text', `${Math.floor(p.mp)} / ${p.maxMp}`);
    set('xpw', E['xp-fill'], 'transform', `scaleX(${clamp(p.xp / xpForLevel(p.level), 0, 1).toFixed(3)})`);
    if (c.xpv !== p.xp) { c.xpv = p.xp; E['xp-fill'].parentNode.title = `Experiência: ${fmt(p.xp)} / ${fmt(xpForLevel(p.level))}`; }
    set('lvl', E['hud-level'], 'text', String(p.level));
    set('gold', E['hud-gold'], 'text', fmt(p.gold));
    set('bag', E['hud-bag'], 'text', `Mochila ${p.bag.items.length}/${p.bag.size}`);
    if (g.mode === 'survival' && g.dungeon && g.dungeon.isOpenWorld) set('loc', $('loc-name'), 'text', g.dungeon.realm(Math.floor(p.x / 32), Math.floor(p.y / 32)).name);
    tog('bagfull', E['hud-bag'], 'full', p.bag.items.length >= p.bag.size);
    tog('pts', E['hud-points'], 'hidden', !(p.points > 0));
    let buffs = '';
    if (p.buffs.fury > 0) buffs += `<span class="buff">Fúria ${Math.ceil(p.buffs.fury)}s</span>`;
    for (const [k, n] of [['bulwark', 'Defesa Absoluta'], ['regen', 'Regeneração'], ['elfstep', 'Passo Élfico'], ['stoneskin', 'Pele de Pedra'], ['nordic', 'Fúria Nórdica']]) if (p.buffs[k] > 0) buffs += `<span class="buff">${n} ${Math.ceil(p.buffs[k])}s</span>`;
    if (p.st.poison > 0) buffs += `<span class="buff poison">Envenenado</span>`;
    if (p.st.slow > 0) buffs += `<span class="buff slow">Lento</span>`;
    set('buffs', E.buffs, 'html', buffs);
    let alive = 0; for (const e of g.enemies) if (!e.dead) alive++;
    set('ec', E['enemy-count'], 'text', String(alive));
    const survival = g.mode === 'survival' && g.survivalRun ? g.survivalRun : null;
    tog('survival-hud', E['survival-hud'], 'hidden', !survival);
    if (survival) {
      const prep = survival.phase === 'preparation';
      const intermission = survival.phase === 'intermission';
      const phaseLabel = prep ? `Preparação · ${fmtTime(Math.ceil(survival.prepRemaining))}`
        : intermission ? `Próxima onda ${survival.wave + 1} · ${fmtTime(Math.ceil(survival.intermissionRemaining))}`
          : `${survival.championWave ? 'Campeões · ' : ''}Onda ${survival.wave} · ${survival.waveSpawned}/${survival.waveCount}`;
      set('locfloor', $('loc-floor'), 'text', phaseLabel);
      set('survphase', E['survival-phase'], 'text', phaseLabel);
      set('survtime', E['survival-time'], 'text', fmtTime(Math.floor(survival.elapsed)));
      set('survkills', E['survival-kills'], 'text', fmt(survival.kills));
      set('survscore', E['survival-score'], 'text', fmt(survival.score));
      const realm = g.dungeon.realm(Math.floor(p.x / 32), Math.floor(p.y / 32));
      const multiplier = survivalRealmMultiplier(realm.danger).toFixed(1).replace('.', ',');
      set('survmultiplier', E['survival-multiplier'], 'text', `×${multiplier}`);
      set('survrecord', E['survival-record'], 'text', `Recorde ${fmt(g.progress.survival ? g.progress.survival.bestScore : 0)} pts`);
    }
    for (const s of this.skillEls) {
      const max = s.racial ? s.S.cd : s.S.cd * (1 - p.cdr), k = clamp(p.cds[s.i] / max, 0, 1);
      set('cd' + s.root.id, s.cd, 'height', (k * 100).toFixed(1) + '%');
      if (s.cdt) set('cdt' + s.root.id, s.cdt, 'text', p.cds[s.i] > 0 ? Math.ceil(p.cds[s.i]).toString() : '');
      tog('nm' + s.root.id, s.root, 'nomana', p.mp < s.S.cost);
    }
    const dk = p.dodgeCd > 0 ? clamp(p.dodgeCd / (p.dodgeMax || 1), 0, 1) : 0;
    if (this.dodgeEl) set('dodge', this.dodgeEl.querySelector('.cd'), 'height', (dk * 100).toFixed(1) + '%');
    set('dodgeT', E['tb-dodge'].querySelector('.cd'), 'height', (dk * 100).toFixed(1) + '%');
    const nh = p.bag.count('hp_potion'), nm = p.bag.count('mp_potion');
    if (this.hpEl) { set('hpc', this.hpEl.querySelector('.count'), 'text', String(nh)); tog('hpe', this.hpEl, 'empty', nh === 0); }
    if (this.mpEl) { set('mpc', this.mpEl.querySelector('.count'), 'text', String(nm)); tog('mpe', this.mpEl, 'empty', nm === 0); }
    set('thpc', E['tb-hp'].querySelector('.count'), 'text', String(nh));
    set('tmpc', E['tb-mp'].querySelector('.count'), 'text', String(nm));
    const it = g.interactable && !g.paused && !g.modal ? g.interactable : null;
    const touch = document.body.classList.contains('touch');
    set('prompt', E.prompt, 'text', it ? (touch ? it.label : `[E] ${it.label}`) : '');
    tog('promptH', E.prompt, 'hidden', !it);
    tog('tint', E['tb-interact'], 'hidden', !it);
    if (this.boss) {
      const b = this.boss;
      set('bossw', E['boss-fill'], 'transform', `scaleX(${clamp(b.hp / b.maxHp, 0, 1).toFixed(3)})`);
      set('bosst', E['boss-text'], 'text', `${Math.max(0, Math.ceil(b.hp))} / ${b.maxHp}${b.phase2 ? ' · FÚRIA' : ''}`);
    }
  },
};
