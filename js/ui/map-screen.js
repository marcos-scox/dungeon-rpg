/**
 * Tela do atlas: regiões descobertas e estatísticas de exploração.
 */
import { $, esc } from '../core/utils.js';
import { DUNGEONS } from '../dungeon/dungeons.js';
import { drawWorldMinimap } from '../world/world-render.js';

// métodos de UI definidos neste módulo (instalados na classe com mixin())
export const mapScreenMethods = {
  // atlas: todas as regiões já descobertas, inclusive as de outras masmorras e de visitas anteriores
  renderMap() {
    const g = this.g, cv = $('bigmap'), sel = $('map-region');
    if (g.mode === 'survival' && g.dungeon) {
      $('map-title').textContent = 'Mundo de Umbra'; sel.innerHTML = '<option>Mundo aberto — quatro reinos</option>';
      drawWorldMinimap(cv.getContext('2d'), cv.width, g, true);
      const saved = D => D.savedExplored ? D.savedExplored.reduce((n, v) => n + v, 0) : 0;
      $('map-stats').innerHTML = '<b>Quatro reinos</b> · Encruzilhada · Altavento · Maréluz · Velhapedra · Ignara<br><span class="muted">Azul = mapa salvo em marcos (' + saved(g.dungeon) + ' células); claro = exploração desta sessão ainda não salva. Marcos e santuários aparecem como pontos de interesse.</span>';
      return;
    }
    if (g.state === 'play') g.syncDiscovery();
    const keys = Object.keys(g.atlas).sort((a, b) => { const [da, fa] = a.split(':').map(Number), [db, fb] = b.split(':').map(Number); return da - db || fa - fb; });
    if (!keys.length) { $('map-title').textContent = 'Atlas'; sel.innerHTML = ''; $('map-stats').textContent = 'Nenhuma região descoberta ainda.'; g.drawAtlas(cv.getContext('2d'), cv.width, null); return; }
    const cur = g.state === 'play' && g.dungeon ? g.dungeon.atlasKey : null;
    if (!this.mapKey || !g.atlas[this.mapKey]) this.mapKey = cur || keys[keys.length - 1];
    sel.innerHTML = keys.map(k => { const e = g.atlas[k]; return `<option value="${k}"${k === this.mapKey ? ' selected' : ''}>${esc(DUNGEONS[e.dungeon].name)} — andar ${e.floor}${k === cur ? ' (você está aqui)' : ''} · ${e.disc.pct}%</option>`; }).join('');
    g.drawAtlas(cv.getContext('2d'), cv.width, this.mapKey);
    const e = g.atlas[this.mapKey], L = e.layout, d = e.disc;
    $('map-title').textContent = `${DUNGEONS[e.dungeon].name} — andar ${e.floor}`;
    const poiNames = { start: 'Entrada', stairs: 'Escadas', lair: 'Covil do chefe', portal: 'Portal' };
    const pois = d.pois.map(p => poiNames[p] || (p.startsWith('secret') ? 'Sala secreta' : p)).join(', ') || 'nenhum';
    const dset = new Set(keys.map(k => k.split(':')[0]));
    $('map-stats').innerHTML = `<b>${d.pct}% explorado</b> · Salas: ${d.rooms.length}/${L.rooms.length} · Baús abertos: ${d.chests.length} de ${d.chestsSeen.length} encontrados · Passagens secretas: ${d.secrets.length}`
      + (L.bossRoom >= 0 ? ` · Chefe: ${d.boss ? 'derrotado' : 'vivo'}` : '') + `<br>Pontos de interesse: ${esc(pois)} · Visitas: ${d.visits} · Última: ${new Date(d.last).toLocaleDateString('pt-BR')}`
      + `<br><span class="muted">Regiões descobertas: ${keys.length} andar(es) em ${dset.size} masmorra(s) · Masmorras desbloqueadas: ${Math.min(g.progress.unlocked + 1, DUNGEONS.length)}/${DUNGEONS.length}</span>`;
  },
};
