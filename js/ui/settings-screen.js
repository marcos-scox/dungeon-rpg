/**
 * Configurações e salvamento: som, exportar, importar e excluir personagens.
 */
import { $, esc, fmt, fmtAgo, fmtDateTime } from '../core/utils.js';
import { parseSaveFile } from '../persistence/save-file.js';
import { GAME_VERSION, SAVE_FORMAT_VERSION, saveSummary } from '../persistence/save-format.js';

// métodos de UI definidos neste módulo (instalados na classe com mixin())
export const settingsMethods = {
  // ---------------------------------------------------------------- configurações e salvamento
  showSettings() {
    this.settingsOpen = true; this.updateSoundLabels(); this.renderSettings();
    $('scr-settings').classList.remove('hidden');
    clearInterval(this.setTimer); this.setTimer = setInterval(() => this.renderSettings(), 1000);
  },
  hideSettings() { this.settingsOpen = false; clearInterval(this.setTimer); $('scr-settings').classList.add('hidden'); },
  renderSettings() {
    const sv = this.g.saves; if (!sv) return;
    const sum = sv.ready ? sv.summary() : null;
    const st = sv.status === 'saving' ? ['saving', 'Salvando…'] : sv.status === 'error' ? ['error', 'Falha ao salvar — nova tentativa automática em instantes'] : sum ? ['ok', 'Progresso salvo'] : ['none', sv.corrupt ? 'Salvamento danificado' : 'Nenhum progresso salvo'];
    $('s-status').className = 'save-status ' + st[0]; $('s-status').querySelector('span').textContent = st[1];
    const rows = [
      ['Armazenamento', (sv.ready ? sv.kindLabel : '—') + (sv.persisted ? ' · protegido contra limpeza automática' : '')],
      ['Último salvamento', sv.lastSavedAt ? `${fmtDateTime(sv.lastSavedAt)} (${fmtAgo(sv.lastSavedAt)})` : '—'],
      ['Personagem ativo', sum ? `${sum.name} — ${sum.raceName} ${sum.clsName}, nível ${sum.level} · ◆ ${fmt(sum.gold)}` : '—'],
      ['Personagens salvos', String(sv.roster.length)],
      ['Local', sum ? sum.place : '—'],
      ['Regiões do mapa', sum ? `${sum.regions} andar(es) descoberto(s)` : '—'],
      ['Gravações nesta sessão', String(sv.writes)],
      ['Formato', `versão ${SAVE_FORMAT_VERSION} · jogo ${GAME_VERSION}` + (sv.meta && sv.meta.migratedFrom ? ` · migrado de ${sv.meta.migratedFrom}` : '')],
    ];
    $('s-info').innerHTML = rows.map(([a, b]) => `<span>${a}</span><span>${esc(b)}</span>`).join('');
    $('s-export').disabled = !sum;
    $('s-delete').disabled = !sum;
  },
  saveIndicator(st) {
    const el = $('save-ind'); clearTimeout(this.siT);
    el.className = 'show ' + st;
    el.querySelector('.si-text').textContent = st === 'saving' ? 'Salvando…' : st === 'saved' ? 'Progresso salvo' : 'Falha ao salvar';
    if (st === 'saved') this.siT = setTimeout(() => el.classList.remove('show'), 1600);
    if (this.settingsOpen) this.renderSettings();
  },
  pickImport() { const inp = $('import-file'); inp.value = ''; inp.click(); },
  async onImportFile(file) {
    if (!file) return;
    const g = this.g, bad = msgs => { g.sound.play('error'); this.dialog('Não foi possível importar', `<p>O arquivo <b>${esc(file.name)}</b> foi recusado:</p><ul class="dlg-list">${msgs.slice(0, 6).map(m => `<li>${esc(m)}</li>`).join('')}</ul><p class="muted small">Nenhum dado foi alterado.</p>`, null, 'Fechar', true); };
    if (file.size > 5 * 1024 * 1024) { bad(['O arquivo é grande demais para ser um salvamento (limite de 5 MB).']); return; }
    let text = '';
    try { text = await file.text(); } catch (e) { bad(['Não foi possível ler o arquivo.']); return; }
    const res = parseSaveFile(text);
    if (!res.ok) { bad(res.errors); return; }
    const inc = saveSummary(res.data);
    // mesmo personagem (mesmo id) já existe neste navegador: substitui só ele; senão, entra como personagem novo
    const same = g.saves.roster.find(r => r.id === res.data.character.id && !r.corrupt);
    const html = `<p>Arquivo: <b>${esc(inc.name)}</b> — ${esc(inc.raceName)} ${esc(inc.clsName)}, nível ${inc.level} · ◆ ${fmt(inc.gold)} · ${inc.regions} região(ões) do mapa<br><span class="muted small">${esc(inc.place)} · salvo em ${fmtDateTime(inc.savedAt)} · ${esc(res.from)}</span></p>`
      + (same ? `<p class="dlg-warn">Este personagem já existe neste navegador e será substituído pela versão do arquivo, incluindo inventário e mapa descoberto: <b>${esc(same.name)}</b> — ${esc(same.raceName)} ${esc(same.clsName)}, nível ${same.level} (salvo ${fmtAgo(same.savedAt)}). Os outros personagens não são alterados.</p>`
        : `<p class="muted small">Ele será adicionado como um novo personagem. Os personagens existentes (${g.saves.roster.length}) não são alterados.</p>`)
      + (res.warnings.length ? `<p class="muted small">Ajustes automáticos: ${res.warnings.slice(0, 3).map(esc).join('; ')}.</p>` : '');
    this.dialog(same ? 'Substituir personagem?' : 'Importar personagem', html, async () => {
      try { await g.importSave(res.data, same ? 'replace' : 'new'); g.toast(`Personagem importado: ${inc.name}, nível ${inc.level}. Clique em Continuar.`, 'good'); }
      catch (e) { this.dialog('Falha na importação', `Não foi possível gravar o salvamento importado (${esc(e && e.message || e)}). Nenhum personagem existente foi alterado.`, null, 'Fechar', true); g.saves.loadCurrent().then(() => this.showMenu()).catch(() => this.showMenu()); }
    }, same ? 'Substituir' : 'Importar', true);
  },
  // r: entrada da lista de personagens; sem r, exclui o personagem ativo
  confirmDelete(r) {
    const g = this.g, cur = r || g.saves.summary(); if (!cur) return;
    const id = r ? r.id : g.saves.slot, fromList = !$('scr-chars').classList.contains('hidden');
    const who = cur.corrupt ? `o salvamento danificado de <b>${esc(cur.name)}</b>` : `<b>${esc(cur.name)}</b> — ${esc(cur.raceName)} ${esc(cur.clsName)}, nível ${cur.level}`;
    this.dialog('Excluir personagem', `<p>Isto apaga ${who}, com inventário, mapa descoberto, missões e conquistas, deste navegador.</p><p class="dlg-warn">Não é possível desfazer. Se quiser uma cópia, use “Exportar” antes.</p><p class="muted small">Os outros personagens e as configurações de som são mantidos.</p>`, async () => {
      try { await g.deleteSave(id); g.toast('Personagem excluído.', 'good'); if (fromList && g.saves.roster.length) this.showCharacters(); }
      catch (e) { this.dialog('Falha ao excluir', 'Não foi possível excluir agora: ' + esc(e && e.message || e), null, 'Fechar', true); }
    }, 'Excluir definitivamente', true);
  },
};
