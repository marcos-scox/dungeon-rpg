/**
 * Tela do atlas: regiões descobertas e estatísticas de exploração.
 */
import { $, esc } from '../core/utils.js';
import { DUNGEONS } from '../dungeon/dungeons.js';
import { drawWorldMinimap } from '../world/world-render.js';
import { OpenWorld } from '../world/world.js';
import { WORLD_LAYOUT_VERSION } from '../world/world-data.js';

// métodos de UI definidos neste módulo (instalados na classe com mixin())
export const mapScreenMethods = {
  // atlas: todas as regiões de masmorra descobertas, sem misturar o mapa da Sobrevivência
  renderMap() {
    const g = this.g, cv = $('bigmap'), sel = $('map-region'), ctx = cv.getContext('2d');
    if (g.mode === 'survival' && g.dungeon?.isOpenWorld) {
      const D = g.dungeon, savedCount = D.savedExplored ? D.savedExplored.reduce((n, v) => n + v, 0) : 0;
      const exploredCount = D.exploredTiles ? D.exploredTiles.length : 0, provisionalCount = Math.max(0, exploredCount - savedCount);
      $('map-title').textContent = 'Mundo de Umbra'; sel.innerHTML = '<option value="survival:world">Mundo aberto — quatro reinos</option>';
      drawWorldMinimap(ctx, cv.width, g, true);
      $('map-stats').innerHTML = '<b>Quatro reinos</b> · Encruzilhada · Altavento · Maréluz · Velhapedra · Ignara'
        + `<br><span class="muted"><i class="map-legend-swatch saved"></i> Salvo em Marco: ${savedCount} tiles · <i class="map-legend-swatch provisional"></i> Exploração provisória: ${provisionalCount} tiles (hachurada). Pontos: marcos e santuários descobertos; seta branca: herói.</span>`;
      return;
    }

    // No acampamento, só pré-visualiza a máscara persistida e compatível com o mundo atual.
    const savedMap = g.atlas?.['survival:world'];
    if (g.state === 'camp' && savedMap && savedMap.worldSeed === g.worldSeed && savedMap.layoutVersion === WORLD_LAYOUT_VERSION) {
      if (!this._savedWorldPreview || this._savedWorldPreviewEntry !== savedMap || this._savedWorldPreviewSeed !== g.worldSeed) {
        const D = new OpenWorld(g.worldSeed);
        this._savedWorldPreview = D.loadSavedExploration(savedMap) ? D : null;
        this._savedWorldPreviewEntry = savedMap; this._savedWorldPreviewSeed = g.worldSeed;
      }
      if (this._savedWorldPreview) {
        const D = this._savedWorldPreview, savedCount = D.savedExplored.reduce((n, v) => n + v, 0);
        const previewGame = { ...g, dungeon: D, player: { x: D.start.x, y: D.start.y, aim: 0 }, hideMapHero: true, enemies: [], cam: { x: 0, y: 0 } };
        $('map-title').textContent = 'Mundo de Umbra — mapa salvo'; sel.innerHTML = '<option value="survival:world">Mundo aberto — quatro reinos</option>';
        drawWorldMinimap(ctx, cv.width, previewGame, true);
        $('map-stats').innerHTML = `<b>Mapa salvo: ${savedCount} tiles</b> · Encruzilhada · Altavento · Maréluz · Velhapedra · Ignara`
          + '<br><span class="muted"><i class="map-legend-swatch saved"></i> Área salva em Marcos. Só aparecem os pontos de interesse descobertos. A exploração provisória e a posição do herói não são mostradas no acampamento.</span>';
        return;
      }
    }

    if (g.state === 'play' && g.mode !== 'survival') g.syncDiscovery();
    const keys = Object.keys(g.atlas || {}).filter(k => k !== 'survival:world' && g.atlas[k] && DUNGEONS[g.atlas[k].dungeon])
      .sort((a, b) => g.atlas[a].dungeon - g.atlas[b].dungeon || g.atlas[a].floor - g.atlas[b].floor);
    if (!keys.length) {
      $('map-title').textContent = 'Atlas'; sel.innerHTML = '';
      $('map-stats').textContent = 'Nenhuma região de masmorra descoberta ainda.';
      g.drawAtlas(ctx, cv.width, null); return;
    }
    const cur = g.state === 'play' && g.mode !== 'survival' && g.dungeon ? g.dungeon.atlasKey : null;
    if (!this.mapKey || !keys.includes(this.mapKey)) this.mapKey = cur || keys[keys.length - 1];
    sel.innerHTML = keys.map(k => { const e = g.atlas[k]; return `<option value="${k}"${k === this.mapKey ? ' selected' : ''}>${esc(DUNGEONS[e.dungeon].name)} — andar ${e.floor}${k === cur ? ' (você está aqui)' : ''} · ${e.disc.pct}%</option>`; }).join('');
    g.drawAtlas(ctx, cv.width, this.mapKey);
    const e = g.atlas[this.mapKey], L = e.layout, d = e.disc;
    $('map-title').textContent = `${DUNGEONS[e.dungeon].name} — andar ${e.floor}`;
    const poiNames = { start: 'Entrada', stairs: 'Escadas', lair: 'Covil do chefe', portal: 'Portal' };
    const pois = d.pois.map(p => poiNames[p] || (p.startsWith('secret') ? 'Sala secreta' : p)).join(', ') || 'nenhum';
    const dset = new Set(keys.map(k => String(g.atlas[k].dungeon)));
    $('map-stats').innerHTML = `<b>${d.pct}% explorado</b> · Salas: ${d.rooms.length}/${L.rooms.length} · Baús abertos: ${d.chests.length} de ${d.chestsSeen.length} encontrados · Passagens secretas: ${d.secrets.length}`
      + (L.bossRoom >= 0 ? ` · Chefe: ${d.boss ? 'derrotado' : 'vivo'}` : '') + `<br>Pontos de interesse: ${esc(pois)} · Visitas: ${d.visits} · Última: ${new Date(d.last).toLocaleDateString('pt-BR')}`
      + `<br><span class="muted">Regiões descobertas: ${keys.length} andar(es) em ${dset.size} masmorra(s) · Masmorras desbloqueadas: ${Math.min(g.progress.unlocked + 1, DUNGEONS.length)}/${DUNGEONS.length}</span>`;
  },
};
