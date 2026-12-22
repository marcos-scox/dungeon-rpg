/**
 * Tela do personagem: atributos (com origem de cada bônus), estatísticas, habilidades, missões e conquistas.
 */
import { ATTR_INFO, xpForLevel } from '../character/attributes.js';
import { RACES, RACE_ORDER, raceModsText } from '../character/races.js';
import { normalizeLook } from '../character/player.js';
import { SKILLS } from '../character/skills.js';
import { $, esc, fmt, fmtTime } from '../core/utils.js';
import { ACHIEVEMENTS, QUESTS } from '../progression/achievements.js';
import { paintIcon } from './icons.js';
import { dmgRange } from './inventory-screen.js';

// cores prontas para a skin (null = sem cor)
const LOOK_PRESETS = [[null, 'Sem cor'], ['#c0392b', 'Carmesim'], ['#e67e22', 'Brasa'], ['#d4ac0d', 'Ouro'], ['#27ae60', 'Floresta'], ['#16a085', 'Esmeralda'],
  ['#5dade2', 'Gelo'], ['#2e4fbf', 'Real'], ['#8e44ad', 'Arcano'], ['#e84393', 'Rosa'], ['#34495e', 'Sombra'], ['#ecf0f1', 'Neve']];

// métodos de UI definidos neste módulo (instalados na classe com mixin())
export const characterScreenMethods = {
  renderCharacter() {
    const g = this.g, p = g.player; if (!p) return;
    this.drawPortrait($('char-portrait'), p.cls, 0, p.race, p.look, p.weapon);
    $('char-name').textContent = p.name;
    $('char-name-input').value = p.name;
    $('char-name-editor').classList.add('hidden');
    $('char-name-error').textContent = '';
    $('char-id-meta').innerHTML = `<div class="muted">${p.R.name} ${p.C.name} · Nível ${p.level}</div><div class="small muted">Raça: ${raceModsText(p.R).join(', ')}</div><div class="small muted">Experiência: ${fmt(p.xp)} / ${fmt(xpForLevel(p.level))}</div>`;
    const at = $('char-attrs'); at.innerHTML = '';
    for (const k of ['str', 'def', 'int', 'agi']) {
      const row = document.createElement('div'); row.className = 'attr'; const eq = p.raw[k] - p.base[k], rm = p.R.mods[k] || 0;
      const parts = [`base ${p.base[k]}`]; if (eq) parts.push(`equip. ${eq > 0 ? '+' : ''}${eq}`); if (rm) parts.push(`${p.R.name} ${rm > 0 ? '+' : '−'}${Math.round(Math.abs(rm) * 100)}%`);
      row.innerHTML = `<div><div class="an">${ATTR_INFO[k].n}${p.C.primary === k ? ' ★' : ''}</div><div class="ad">${ATTR_INFO[k].d}</div><div class="ab2">${parts.join(' · ')}</div></div><div class="av">${p[k]}</div>`;
      const b = document.createElement('button'); b.textContent = '+'; b.title = 'Adicionar 1 ponto em ' + ATTR_INFO[k].n; b.disabled = p.points <= 0;
      b.addEventListener('click', () => { if (p.allocate(k)) { g.sound.play('click'); this.renderCharacter(); g.save(); } });
      row.appendChild(b); at.appendChild(row);
    }
    $('char-points').textContent = p.points > 0 ? `Pontos disponíveis: ${p.points}` : 'Suba de nível para ganhar mais pontos.';
    $('char-derived').innerHTML = [
      ['Vida', `${Math.ceil(p.hp)} / ${p.maxHp}`], ['Mana', `${Math.floor(p.mp)} / ${p.maxMp}`], ['Dano', dmgRange(p)],
      ['Armadura', `${p.armor} (−${Math.round((1 - 100 / (100 + p.armor)) * 100)}% de dano)`], ['Chance de crítico', Math.round(p.crit * 100) + '%'],
      ['Velocidade de ataque', Math.round(p.aspd * 100) + '%'], ['Velocidade de movimento', Math.round(p.speed)], ['Regeneração de mana', p.mregen.toFixed(1) + '/s'],
      ['Regeneração de vida', p.hregen.toFixed(1) + '/s'], ['Redução de recarga', Math.round(p.cdr * 100) + '%'], ['Roubo de vida', Math.round(p.leech * 100) + '%'],
      ['Resistência', Math.round(p.res * 100) + '% (projéteis, magia, veneno, lentidão)'],
    ].map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('');
    const sk = $('char-skills'); sk.innerHTML = '';
    const addSk = (icon, name, meta, desc) => { const r = document.createElement('div'); r.className = 'sk-row'; const cv = document.createElement('canvas'); cv.width = 80; cv.height = 80; paintIcon(cv, icon, '#ffffff'); r.appendChild(cv); r.insertAdjacentHTML('beforeend', `<div><div class="skn">${name}</div><div class="skc">${meta}</div><div class="skd">${desc}</div></div>`); sk.appendChild(r); };
    addSk(p.C.attack.icon, p.C.attack.name, 'Ataque básico · sem custo', p.C.attack.desc);
    p.C.skills.forEach((id, i) => { const S = SKILLS[id]; addSk(S.icon, `${S.name} <span class="muted small">[${i + 1}]</span>`, `Mana ${S.cost} · Recarga ${(S.cd * (1 - p.cdr)).toFixed(1)} s`, S.desc); });
    addSk(p.racial.icon, `${p.racial.name} <span class="muted small">[4]</span>`, `Habilidade racial (${p.R.name}) · sem custo · Recarga ${p.racial.cd} s`, p.racial.desc);
    const s = g.stats;
    $('char-quests').innerHTML = QUESTS.map(q => {
      const st = g.quests[q.id], cls = !st ? 'locked' : st.state;
      const label = !st ? 'Bloqueada' : st.state === 'done' ? `Concluída em ${new Date(st.doneAt).toLocaleDateString('pt-BR')}` : 'Em andamento' + (q.prog ? ` · ${q.prog(g)}` : '');
      return `<div class="quest ${cls}"><span class="qi">${st && st.state === 'done' ? '✓' : st ? '◆' : '·'}</span><div><div class="qn">${esc(q.name)}</div><div class="qd">${esc(q.desc)} <i>${label}</i></div></div></div>`;
    }).join('');
    const got = new Map(g.achievements.map(a => [a.id, a.at]));
    $('ach-count').textContent = `${got.size}/${ACHIEVEMENTS.length}`;
    $('char-ach').innerHTML = ACHIEVEMENTS.map(a => { const at = got.get(a.id); return `<div class="ach ${at ? 'on' : ''}" title="${esc(a.desc)}"><div class="an2">${at ? '★' : '☆'} ${esc(a.name)}</div><div class="ad2">${esc(a.desc)}${at ? ` · ${new Date(at).toLocaleDateString('pt-BR')}` : ''}</div></div>`; }).join('');
    this.renderLook();
    $('char-records').innerHTML = [['Inimigos derrotados', fmt(s.kills)], ['Campeões derrotados', fmt(s.elites)], ['Chefes derrotados', s.bosses], ['Baús abertos', s.chests], ['Ouro coletado', '◆ ' + fmt(s.gold)], ['Mortes', s.deaths], ['Tempo de jogo', fmtTime(s.time)]].map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('');
  },
  // ---------------------------------------------------------------- aparência: skin e cor (somente visual)
  renderLook() {
    const g = this.g, p = g.player; if (!p) return;
    this.bindLook();
    const L = p.look, skin = L.skin || p.race;
    const box = $('look-skins'); box.innerHTML = '';
    for (const id of RACE_ORDER) {
      const b = document.createElement('button'); b.className = 'look-skin' + (skin === id ? ' on' : ''); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', skin === id ? 'true' : 'false');
      b.title = `Visual de ${RACES[id].name}` + (id === p.race ? ' (sua raça)' : ''); b.dataset.skin = id;
      b.innerHTML = `<canvas width="92" height="92"></canvas><span>${RACES[id].name}</span>`;
      b.addEventListener('click', () => this.setLook({ skin: id === p.race ? null : id }));
      box.appendChild(b);
      this.drawPortrait(b.querySelector('canvas'), p.cls, 0, p.race, { skin: id, color: L.color, tint: L.tint }, p.weapon);
    }
    const sw = $('look-swatches'); sw.innerHTML = '';
    for (const [c, n] of LOOK_PRESETS) {
      const b = document.createElement('button'); b.className = 'look-sw' + (c ? '' : ' none') + ((L.color || null) === c && (c ? L.tint > 0 : true) ? ' on' : '');
      if (c) b.style.background = c; b.title = n; b.setAttribute('aria-label', n);
      b.addEventListener('click', () => this.setLook(c ? { color: c, tint: L.tint > 0.05 ? L.tint : 0.6 } : { color: null, tint: 0 }));
      sw.appendChild(b);
    }
    $('look-color').value = L.color || '#c9a24a';
    $('look-tint').value = Math.round(L.tint * 100); $('look-tint-val').textContent = Math.round(L.tint * 100) + '%';
  },
  bindLook() {
    if (this.lookBound) return; this.lookBound = true;
    $('look-color').addEventListener('input', e => { const p = this.g.player; if (p) this.setLook({ color: e.target.value, tint: p.look.tint > 0.05 ? p.look.tint : 0.6 }, true); });
    $('look-color').addEventListener('change', () => this.g.save('character', true));
    $('look-tint').addEventListener('input', e => this.setLook({ tint: (+e.target.value) / 100 }, true));
    $('look-tint').addEventListener('change', () => this.g.save('character', true));
    $('look-reset').addEventListener('click', () => { this.g.sound.play('click'); this.setLook({ skin: null, color: null, tint: 0 }); });
  },
  // live = arrastando o controle: atualiza o retrato sem gravar a cada passo
  setLook(patch, live) {
    const g = this.g, p = g.player; if (!p) return;
    p.look = normalizeLook(Object.assign({}, p.look, patch));
    if (!p.look.color) p.look.tint = 0;
    this.drawPortrait($('char-portrait'), p.cls, 0, p.race, p.look, p.weapon);
    if (live) { $('look-tint-val').textContent = Math.round(p.look.tint * 100) + '%'; if (+$('look-tint').value !== Math.round(p.look.tint * 100)) $('look-tint').value = Math.round(p.look.tint * 100); this.lookDirty = true; clearTimeout(this.lookT); this.lookT = setTimeout(() => this.renderLook(), 120); }
    else { g.sound.play('equip'); this.renderLook(); g.save('character', true); }
    if ($('portrait')) this.drawPortrait($('portrait'), p.cls, 0, p.race, p.look, p.weapon);
    if (g.state === 'camp') this.renderCamp();
  },
  beginNameEdit() {
    const p = this.g.player; if (!p) return;
    const input = $('char-name-input'); input.value = p.name; $('char-name-error').textContent = '';
    $('char-name-editor').classList.remove('hidden'); input.focus(); input.select();
  },
  cancelNameEdit() { $('char-name-editor').classList.add('hidden'); $('char-name-error').textContent = ''; },
  saveNameEdit() {
    const g = this.g, p = g.player; if (!p) return;
    const name = $('char-name-input').value.trim(), error = $('char-name-error');
    if (!name) { error.textContent = 'Digite um nome para o herói.'; return; }
    if (name.length > 24) { error.textContent = 'O nome pode ter no máximo 24 caracteres.'; return; }
    p.name = name;
    this.cancelNameEdit(); this.renderCharacter();
    if ($('hud-name')) $('hud-name').textContent = name;
    if (g.state === 'camp') this.renderCamp();
    g.save('character', true);
  },
};
