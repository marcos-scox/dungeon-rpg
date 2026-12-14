/**
 * Menu principal, lista de personagens, acampamento e telas de morte e vitória.
 */
import { BOSSES } from '../combat/bosses.js';
import { $, esc, fmt, fmtAgo, fmtDateTime, fmtTime } from '../core/utils.js';
import { DUNGEONS } from '../dungeon/dungeons.js';
import { xpForLevel } from '../character/attributes.js';
import { drawHero } from '../render/hero-sprite.js';
import { mk } from './dom.js';

// métodos de UI definidos neste módulo (instalados na classe com mixin())
export const menuMethods = {
  showMenu() {
    this.hideScreens(); this.closeModal(true); this.hideHud();
    const sv = this.g.saves, ready = !!(sv && sv.ready), s = ready ? sv.summary() : null, n = ready ? sv.roster.length : 0;
    const cont = $('m-continue'), nw = $('m-new'), ch = $('m-chars');
    cont.classList.toggle('hidden', ready && !s && !sv.corrupt);
    cont.disabled = !s;
    $('m-continue-info').textContent = !ready ? 'Verificando progresso salvo…' : s ? `${s.name} · ${s.raceName} ${s.clsName}, nível ${s.level} — salvo em ${fmtDateTime(s.savedAt)}` : 'Salvamento danificado — veja Personagens';
    ch.classList.toggle('hidden', ready && !n); ch.disabled = !ready;
    $('m-chars-info').textContent = n ? `${n} personagem(ns) neste navegador` : '';
    nw.disabled = !ready; $('m-settings').disabled = !ready;
    nw.classList.toggle('primary', ready && !s);
    $('m-foot').textContent = !ready ? 'Abrindo o banco de dados local…' : `Progresso salvo automaticamente neste navegador · ${sv.backend.kind === 'indexeddb' ? 'IndexedDB' : sv.backend.kind === 'localstorage' ? 'modo de compatibilidade' : 'sem armazenamento persistente'}`;
    this.updateSoundLabels();
    $('scr-menu').classList.remove('hidden');
  },
  refreshMenu() { if (!$('scr-menu').classList.contains('hidden')) this.showMenu(); else if (!$('scr-chars').classList.contains('hidden')) this.showCharacters(); },
  // ---------------------------------------------------------------- lista de personagens
  showCharacters() {
    const g = this.g, sv = g.saves; this.hideScreens(); this.closeModal(true); this.hideHud();
    const list = $('char-list'); list.innerHTML = '';
    $('chars-sub').textContent = sv.roster.length ? `${sv.roster.length} personagem(ns) salvos neste navegador. Cada um tem raça, classe, inventário, mapa e progresso próprios.` : 'Nenhum personagem salvo neste navegador.';
    for (const r of sv.roster) {
      const card = document.createElement('div'); card.className = 'panel chcard' + (r.corrupt ? ' corrupt' : '');
      const cv = document.createElement('canvas'); cv.width = 144; cv.height = 144; card.appendChild(cv);
      const info = document.createElement('div'); info.className = 'ci';
      if (r.corrupt) info.innerHTML = `<div class="cn">${esc(r.name)}</div><div style="color:#f0a090">Salvamento danificado: não pode ser carregado.</div><div class="muted small">Salvo ${fmtAgo(r.savedAt)}. Ele não foi apagado automaticamente.</div>`;
      else info.innerHTML = `<div class="cn">${esc(r.name)}${r.id === sv.lastSlot ? '<span class="tag">último jogado</span>' : ''}</div><div>${esc(r.raceName)} ${esc(r.clsName)} · Nível ${r.level} · ◆ ${fmt(r.gold)}</div><div class="muted small">${esc(r.place)} · ${r.regions} região(ões) do mapa · salvo ${fmtAgo(r.savedAt)}</div>`;
      card.appendChild(info);
      const bx = document.createElement('div'); bx.className = 'cb';
      if (!r.corrupt) {
        bx.appendChild(mk('Jogar', 'btn sm primary', () => this.playCharacter(r.id)));
        bx.appendChild(mk('Exportar', 'btn xs', async () => { try { await g.exportSave(r.id); } catch (e) { this.dialog('Falha ao exportar', 'Não foi possível gerar o arquivo: ' + (e && e.message || e), null, 'Fechar'); } }));
      }
      bx.appendChild(mk('Excluir', 'btn xs danger', () => this.confirmDelete(r)));
      card.appendChild(bx); list.appendChild(card);
      if (!r.corrupt) this.drawPortrait(cv, r.cls, 0, r.race);
    }
    $('scr-chars').classList.remove('hidden');
  },
  async playCharacter(id) {
    const g = this.g;
    try { await g.selectCharacter(id); }
    catch (e) { this.dialog('Não foi possível carregar', `<p>${esc(e && e.message || e)}</p><p class="muted small">Nenhum dado foi alterado.</p>`, null, 'Fechar', true); g.saves.refreshRoster().then(() => this.showCharacters()); }
  },
  drawPortrait(cv, cls, t, race) {
    if (!cv) return;
    const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    const s = cv.width / 58; g.setTransform(s, 0, 0, s, cv.width / 2, cv.height * 0.66);
    drawHero(g, cls, { t: t || 0, aim: -0.25, swing: -1, race });
    g.setTransform(1, 0, 0, 1, 0, 0);
  },
  // ---------------------------------------------------------------- acampamento
  showCamp() { this.hideScreens(); this.hideHud(); $('scr-camp').classList.remove('hidden'); this.closeModal(true); },
  renderCamp() {
    const g = this.g, p = g.player, prog = g.progress; if (!p) return;
    const xpMax = xpForLevel(p.level), xpPct = Math.max(0, Math.min(100, p.xp / xpMax * 100));
    const equipped = Object.values(p.equip || {}).filter(Boolean);
    const gear = equipped.length ? equipped.slice(0, 3).map(it => `<span title="${esc(it.name)}">${esc(it.name)}</span>`).join('') : '<span>Nenhum equipamento equipado</span>';
    $('camp-hero').innerHTML = `<canvas width="72" height="72" id="camp-portrait"></canvas><div class="camp-player"><b>${esc(p.name)}</b><small>${esc(p.R.name)} · ${esc(p.C.name)}</small><div class="camp-xp"><i style="width:${xpPct}%"></i></div><small>Nível ${p.level} · ${fmt(p.xp)} / ${fmt(xpMax)} XP</small></div><div class="camp-wallet"><strong>◆ ${fmt(p.gold)}</strong><small>${p.bag.items.length}/${p.bag.size} espaços</small></div>`;
    this.drawPortrait($('camp-portrait'), p.cls, 0, p.race);
    const stageCv = $('camp-stage-portrait') && $('camp-stage-portrait').querySelector('canvas');
    if (stageCv) this.drawPortrait(stageCv, p.cls, 0, p.race);
    if (this.campAnim) cancelAnimationFrame(this.campAnim);
    const idle = (now) => {
      if ($('scr-camp').classList.contains('hidden')) return;
      if (stageCv) this.drawPortrait(stageCv, p.cls, now / 1000, p.race);
      this.campAnim = requestAnimationFrame(idle);
    };
    this.campAnim = requestAnimationFrame(idle);
    $('camp-stage-meta').innerHTML = `<b>${esc(p.name)}</b><span>${esc(p.R.name)} · ${esc(p.C.name)} · Nível ${p.level}</span><div class="hero-gear"><em>Equipamentos</em>${gear}</div>${p.points ? `<small class="hero-points">${p.points} ponto(s) de atributo disponível(is)</small>` : ''}`;
    const list = $('dungeon-list'); list.innerHTML = '';
    const recommended = DUNGEONS.findIndex((d, i) => i <= prog.unlocked && ((!d.endless && !prog.bosses[i]) || d.endless));
    const recIndex = recommended < 0 ? Math.min(prog.unlocked, DUNGEONS.length - 1) : recommended;
    const rec = DUNGEONS[recIndex] || DUNGEONS[0];
    $('camp-recommendation').innerHTML = `<div class="rec-icon">♜</div><h2>${esc(rec.name)}</h2><p>${esc(rec.desc)}</p><div class="rec-stats"><span><b>PERIGO</b><strong>${rec.danger}${rec.endless ? '+' : '–' + (rec.danger + rec.floors - 1)}</strong></span><span><b>ANDARES</b><strong>${rec.endless ? '∞' : rec.floors}</strong></span><span><b>CHEFE</b><strong>${rec.boss ? esc(BOSSES[rec.boss].name) : 'A cada 5'}</strong></span></div><div class="rec-loot"><b>Recompensas possíveis</b><span>Ouro · XP · itens de inimigos</span></div><button class="btn primary rec-enter">Entrar na masmorra <span>→</span></button>`;
    const recBtn = $('camp-recommendation').querySelector('.rec-enter');
    if (recBtn) recBtn.addEventListener('click', () => {
      if (g.run && g.run.dungeon === recIndex) g.resumeRun();
      else if (g.run) this.dialog('Nova expedição', `Você tem uma expedição em andamento em ${DUNGEONS[g.run.dungeon].name} (andar ${g.run.floor}). Iniciar outra descartará esse progresso.`, () => g.startRun(recIndex), 'Iniciar');
      else g.startRun(recIndex);
    });
    DUNGEONS.forEach((d, i) => {
      const unlocked = i <= prog.unlocked, done = !d.endless && prog.bosses[i];
      const row = document.createElement('div'); row.className = 'dcard' + (unlocked ? '' : ' locked');
      const status = !unlocked ? `<span class="lk">Bloqueada — derrote o chefe anterior</span>` : done ? `<span class="ok">✓ Chefe derrotado: ${esc(BOSSES[d.boss].name)}</span>` : d.endless ? `<span class="muted">Recorde: andar ${prog.endlessBest || 0}</span>` : `<span class="muted">Chefe: ${esc(BOSSES[d.boss].name)}</span>`;
      const danger = d.endless ? `Perigo ${d.danger}+` : `Perigo ${d.danger}–${d.danger + d.floors - 1}`;
      row.innerHTML = `<div><div class="dn">${esc(d.name)}</div><div class="dd">${esc(d.desc)}</div><div class="dmeta"><span>${danger}</span><span>${d.endless ? '∞ andares' : d.floors + ' andares'}</span></div><div class="ds">${status}</div></div><div class="dbtns"></div>`;
      const btns = row.querySelector('.dbtns');
      if (unlocked) {
        if (g.run && g.run.dungeon === i) {
          btns.appendChild(mk(`Retomar andar ${g.run.floor}`, 'btn sm primary', () => g.resumeRun()));
          btns.appendChild(mk('Recomeçar', 'btn xs', () => this.dialog('Recomeçar masmorra', 'O progresso de andares desta expedição será descartado. Começar do andar 1?', () => g.startRun(i), 'Recomeçar')));
        } else {
          btns.appendChild(mk('Entrar', 'btn sm primary', () => {
            if (g.run) this.dialog('Nova expedição', `Você tem uma expedição em andamento em ${DUNGEONS[g.run.dungeon].name} (andar ${g.run.floor}). Iniciar outra descartará esse progresso.`, () => g.startRun(i), 'Iniciar');
            else g.startRun(i);
          }));
        }
      }
      list.appendChild(row);
    });
    this.renderMarketSummary();
  },
  showDeath(info) {
    this.closeModal(true); this.hideHud();
    const d = DUNGEONS[info.dungeon] || DUNGEONS[0];
    $('death-info').innerHTML = `Morto por <b style="color:#ff8a7a">${esc(info.by)}</b><br>${esc(d.name)} — andar ${info.floor}<br>Ouro perdido: <span class="gold">◆ ${fmt(info.lost)}</span><br><span class="muted small">Seu nível, itens e equipamentos foram mantidos. A masmorra recomeça do primeiro andar.</span>`;
    $('scr-death').classList.remove('hidden');
  },
  showVictory() {
    const g = this.g, s = g.stats, p = g.player;
    $('victory-info').innerHTML = `O Cavaleiro Sem Nome caiu e a maldição sobre Umbra se desfez.<br><br><b>${esc(p.name)}</b> · ${p.C.name} nível ${p.level}<br>Inimigos derrotados: ${fmt(s.kills)} · Chefes: ${s.bosses} · Mortes: ${s.deaths}<br>Tempo de jogo: ${fmtTime(s.time)}<br><br><span style="color:var(--gold2)">O Abismo Eterno foi desbloqueado: andares infinitos com um chefe a cada 5 andares.</span>`;
    $('scr-victory').classList.remove('hidden');
  },
};
