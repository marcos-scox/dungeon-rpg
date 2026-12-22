/**
 * Tela do personagem: atributos (com origem de cada bônus), estatísticas, habilidades, missões e conquistas.
 */
import { ATTR_INFO, xpForLevel } from '../character/attributes.js';
import { raceModsText } from '../character/races.js';
import { SKILLS } from '../character/skills.js';
import { $, esc, fmt, fmtTime } from '../core/utils.js';
import { ACHIEVEMENTS, QUESTS } from '../progression/achievements.js';
import { heroParts, normalizeLook, partMap } from '../render/hero-colors.js';
import { drawHero, heroFrame } from '../render/hero-sprite.js';
import { paintIcon } from './icons.js';
import { dmgRange } from './inventory-screen.js';

// cores prontas de cada tipo de peça
const PALETTES = {
  hair: [['#1d1a22', 'Preto'], ['#4a2c1a', 'Castanho-escuro'], ['#7d4a24', 'Castanho'], ['#b5531c', 'Ruivo'], ['#d9a441', 'Loiro'], ['#f0dca0', 'Platinado'], ['#8d8f98', 'Grisalho'], ['#f2f3f8', 'Branco'], ['#c0263a', 'Vermelho'], ['#e667a8', 'Rosa'], ['#8a4fd0', 'Roxo'], ['#3f7be0', 'Azul'], ['#2fb58a', 'Verde-água']],
  skin: [['#fbe0cc', 'Porcelana'], ['#f0c29b', 'Clara'], ['#d99c6c', 'Dourada'], ['#b5774a', 'Morena'], ['#8a5533', 'Marrom'], ['#5d3822', 'Escura'], ['#a8c94a', 'Verde-troll'], ['#5f9a4a', 'Verde-musgo'], ['#7fa8c9', 'Azul-gelo'], ['#9a86c4', 'Violeta'], ['#c25a48', 'Rubra'], ['#a9adb5', 'Cinza']],
  cloth: [['#26242c', 'Preto'], ['#6b6f7a', 'Aço'], ['#c9ced8', 'Prata'], ['#f3eee0', 'Marfim'], ['#a51f2d', 'Carmesim'], ['#e0672a', 'Brasa'], ['#dca62e', 'Ouro'], ['#7a5230', 'Couro'], ['#3d7a3a', 'Floresta'], ['#1f9a86', 'Esmeralda'], ['#58b6e6', 'Gelo'], ['#2c4fb8', 'Real'], ['#7436b0', 'Arcano'], ['#d9468c', 'Rosa']],
};

// giro da prévia: [quadro da folha, espelhado]
const TURNS = [[0, false], [3, false], [2, false], [3, true]];
// enquadramento da prévia: sobra espaço em volta para armas longas
const FIT = 0.82, viewOf = cv => { const s = cv.height * FIT / 82; return { s, x: (cv.width - 76 * s) / 2, y: cv.height * 0.97 - 82 * s }; };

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
  // ---------------------------------------------------------------- aparência: cor por peça (somente visual)
  renderLook() {
    const p = this.g.player; if (!p) return;
    this.bindLook();
    const list = heroParts(p.race, p.cls), cur = list.find(q => q.id === this.lookPart) || list[0]; if (!cur) return;
    this.lookPart = cur.id; const colors = p.look.parts;
    const box = $('look-parts'), focus = document.activeElement && box.contains(document.activeElement); box.innerHTML = '';
    for (const q of list) {
      const b = document.createElement('button'), on = q === cur; b.className = 'look-part' + (on ? ' on' : ''); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(on));
      b.innerHTML = `<i style="background:${colors[q.id] || q.original}"></i><span>${q.name}</span>`;
      b.addEventListener('click', () => this.selectLookPart(q.id)); box.appendChild(b); if (on && focus) b.focus();
    }
    $('look-part-name').textContent = cur.name; $('look-original').disabled = !colors[cur.id];
    const sw = $('look-swatches'), preset = PALETTES[cur.palette], chosen = colors[cur.id]; sw.innerHTML = '';
    for (const [c, n] of preset) {
      const b = document.createElement('button'); b.className = 'look-sw' + (chosen === c ? ' on' : ''); b.style.background = c; b.title = n; b.setAttribute('aria-label', n);
      b.addEventListener('click', () => this.setLookColor(cur.id, c)); sw.appendChild(b);
    }
    const custom = document.createElement('label'); custom.className = 'look-sw look-custom' + (chosen && !preset.some(q => q[0] === chosen) ? ' on' : ''); custom.title = 'Outra cor';
    custom.innerHTML = `<input type="color" value="${chosen || cur.original}" aria-label="Escolher outra cor"><span>+</span>`;
    const input = custom.firstChild;
    input.addEventListener('input', () => this.setLookColor(cur.id, input.value, true));   // arrastando: só atualiza a prévia
    input.addEventListener('change', () => this.setLookColor(cur.id, input.value));
    sw.appendChild(custom);
    this.drawLookPreview();
  },
  bindLook() {
    if (this.lookBound) return; this.lookBound = true; this.lookFrame = 0;
    const turn = d => { this.lookFrame = (this.lookFrame + d + 4) % 4; this.g.sound.play('click'); this.drawLookPreview(); };
    $('look-left').addEventListener('click', () => turn(1)); $('look-right').addEventListener('click', () => turn(-1));
    $('look-original').addEventListener('click', () => this.setLookColor(this.lookPart, null));
    $('look-reset').addEventListener('click', () => this.setLookParts({}));
    $('look-random').addEventListener('click', () => {
      const p = this.g.player, any = a => a[Math.floor(Math.random() * a.length)][0], parts = {};
      // duas cores de roupa por sorteio, para o conjunto combinar; a pele não muda
      const main = any(PALETTES.cloth), second = any(PALETTES.cloth.filter(c => c[0] !== main));
      for (const q of heroParts(p.race, p.cls)) if (q.id !== 'skin') parts[q.id] = q.id === 'hair' ? any(PALETTES.hair) : q.id === 'boots' ? '#7a5230' : q.id === 'chest' || q.id === 'hat' ? main : second;
      if (p.look.parts.skin) parts.skin = p.look.parts.skin;
      this.setLookParts(parts);
    });
    $('look-preview').addEventListener('click', e => {
      const p = this.g.player, cv = e.currentTarget, r = cv.getBoundingClientRect(), [frame, mirror] = TURNS[this.lookFrame], f = p && heroFrame(p.race, p.cls, p.look, frame); if (!f) return;
      const v = viewOf(cv), sx = Math.floor(((e.clientX - r.left) / r.width * cv.width - v.x) / v.s), px = mirror ? f.w - 1 - sx : sx, py = Math.floor(((e.clientY - r.top) / r.height * cv.height - v.y) / v.s), map = partMap(f.key);
      let best = 0, bd = 1e9;   // a peça mais próxima do toque (o dedo cobre vários pixels)
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = px + dx, y = py + dy; if (x < 0 || y < 0 || x >= f.w || y >= f.h) continue; const n = map[y * f.sheetW + f.x + x], d = dx * dx + dy * dy; if (n && d < bd) { bd = d; best = n; } }
      const hit = heroParts(p.race, p.cls).find(q => q.n === best); if (hit) this.selectLookPart(hit.id);
    });
  },
  selectLookPart(id) { this.g.sound.play('click'); this.lookPart = id; this.lookFlash = performance.now(); this.renderLook(); },
  setLookColor(id, color, live) { const parts = Object.assign({}, this.g.player.look.parts); if (color) parts[id] = color; else delete parts[id]; this.setLookParts(parts, live); },
  // live = arrastando no seletor de cor: não recria os botões nem grava a cada passo
  setLookParts(parts, live) {
    const g = this.g, p = g.player; if (!p) return;
    p.look = normalizeLook({ parts });
    this.drawPortrait($('char-portrait'), p.cls, 0, p.race, p.look, p.weapon);
    if (live) { this.drawLookPreview(); return; }
    g.sound.play('equip'); this.renderLook();
    if ($('portrait')) this.drawPortrait($('portrait'), p.cls, 0, p.race, p.look, p.weapon);
    if (g.state === 'camp') this.renderCamp();
    g.save('character', true);
  },
  drawLookPreview() {
    const p = this.g.player, cv = $('look-preview'), [frame, mirror] = TURNS[this.lookFrame || 0], f = p && heroFrame(p.race, p.cls, p.look, frame); if (!f) { clearTimeout(this.lookWait); this.lookWait = setTimeout(() => { if (this.g.modal === 'char') this.drawLookPreview(); }, 120); return; }
    const g = cv.getContext('2d'), v = viewOf(cv), z = v.s * 82 / 48;   // drawHero desenha o quadro com 48 de altura, a partir de y = -36
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(z, 0, 0, z, cv.width / 2, v.y + 36 * z); drawHero(g, p.cls, { t: 0, aim: 0, swing: -1, race: p.race, look: p.look, weapon: p.weapon, frame, mirror, noShadow: true });
    g.setTransform(mirror ? -v.s : v.s, 0, 0, v.s, mirror ? cv.width - v.x : v.x, v.y);
    // a peça escolhida pisca uma vez para mostrar o que será pintado
    const k = 1 - (performance.now() - (this.lookFlash || -1e9)) / 550; if (k <= 0) return;
    const n = (heroParts(p.race, p.cls).find(q => q.id === this.lookPart) || {}).n, map = partMap(f.key);
    g.fillStyle = `rgba(255,240,190,${(k * 0.75).toFixed(2)})`;
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (map[y * f.sheetW + f.x + x] === n) g.fillRect(x, y, 1, 1);
    cancelAnimationFrame(this.lookRaf); this.lookRaf = requestAnimationFrame(() => this.drawLookPreview());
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
