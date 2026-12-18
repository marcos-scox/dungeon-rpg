/**
 * Tela do mercado e resumo no acampamento: estoque, filtros, preços, compra e temporizador.
 */
import { CLASSES } from '../character/classes.js';
import { $, esc, fmt } from '../core/utils.js';
import { qualityLabel } from '../economy/economy.js';
import { MARKET_CATEGORIES, lotCategory } from '../economy/shop-generator.js';
import { CONSUMABLE, RARITY, SLOT_NAME, itemTypeLabel, statText } from '../inventory/items.js';
import { mk } from './dom.js';
import { iconURL } from './icons.js';
import { itemDetailHTML } from './inventory-screen.js';

// métodos de UI definidos neste módulo (instalados na classe com mixin())
export const marketScreenMethods = {
  // ---------------------------------------------------------------- mercado
  // resumo no acampamento: relógio, contagem e destaques do estoque atual
  renderMarketSummary() {
    const g = this.g, m = g.market, el = $('shop-list'); el.innerHTML = ''; if (!m) return;
    const avail = m.lots.filter(l => l.qty > 0), units = avail.reduce((a, l) => a + l.qty, 0);
    $('camp-mk-count').textContent = `${avail.length} mercadoria(s) · ${units} unidade(s)`;
    const top = avail.filter(l => l.item.kind === 'equip').sort((a, b) => b.item.rarity - a.item.rarity || b.price - a.price).slice(0, 4);
    for (const l of top) {
      const it = l.item, R = RARITY[it.rarity], row = document.createElement('div'); row.className = 'shop-item'; row.style.cursor = 'pointer';
      row.innerHTML = `<img src="${iconURL(it.icon, R.color)}" alt=""><div class="si-main"><div class="si-name" style="color:${R.color}">${esc(it.name)}</div><div class="si-sub">${R.name} · ${esc(itemTypeLabel(it))} · Nível ${it.req || it.ilvl}</div></div><span class="price">◆ ${fmt(l.price)}</span>`;
      row.addEventListener('click', () => { this.mkSel = l.id; this.mkTab = 'all'; this.openModal('market'); });
      el.appendChild(row);
    }
    if (!avail.length) el.innerHTML = '<div class="mk-empty">Estoque esgotado. Volte na próxima renovação.</div>';
    const rs = g.runeSummary(1);
    if (rs.count) { const r = document.createElement('div'); r.className = 'shop-item'; r.style.cursor = 'pointer'; r.innerHTML = `<img src="${iconURL('rune_fire', RARITY[2].color)}" alt=""><div class="si-main"><div class="si-name" style="color:#9fe8ff">${rs.count} runa(s) na mochila</div><div class="si-sub">O comerciante compra pelo valor cheio</div></div><span class="price">◆ ${fmt(rs.total)}</span>`; r.addEventListener('click', () => { this.mkTab = 'all'; this.openModal('market'); }); el.prepend(r); }
    this.marketClock();
  },
  marketClock() {
    const m = this.g.market; if (!m) return;
    const s = Math.max(0, Math.ceil(m.remainingMs / 1000)), h = Math.floor(s / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60, pad = n => String(n).padStart(2, '0');
    const txt = h ? `${h}:${pad(mm)}:${pad(ss)}` : `${pad(mm)}:${pad(ss)}`;
    for (const id of ['mk-timer', 'camp-mk-timer']) { const el = $(id); if (el && el.textContent !== txt) el.textContent = txt; }
    const nx = $('mk-next'); if (nx) nx.textContent = '(às ' + new Date(m.nextRefreshAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ')';
  },
  renderMarket() {
    const g = this.g, p = g.player, m = g.market; if (!p || !m) return;
    this.mkTab = this.mkTab || 'all';
    $('mk-gold').textContent = fmt(p.gold);
    const lots = m.lots, avail = lots.filter(l => l.qty > 0);
    $('mk-count').textContent = `${avail.length} de ${lots.length} mercadoria(s) disponível(is) · ${avail.reduce((a, l) => a + l.qty, 0)} unidade(s) em estoque`;
    const bp = $('mk-bag'); bp.textContent = `Mochila ${p.bag.items.length}/${p.bag.size}`; bp.classList.toggle('full', p.bag.items.length >= p.bag.size);
    const tabs = $('mk-tabs'); tabs.innerHTML = '';
    for (const c of MARKET_CATEGORIES) {
      const n = c.id === 'all' ? avail.length : avail.filter(l => lotCategory(l.item) === c.id).length;
      const b = document.createElement('button'); b.className = 'mk-tab' + (this.mkTab === c.id ? ' on' : ''); b.setAttribute('role', 'tab'); b.dataset.tab = c.id;
      b.innerHTML = `${c.n} <small>${n}</small>`;
      b.addEventListener('click', () => { this.mkTab = c.id; g.sound.play('click'); this.renderMarket(); });
      tabs.appendChild(b);
    }
    const order = { weapon: 0, armor: 1, helmet: 2, boots: 3, ring: 4, potion: 5, special: 6 };
    const shown = lots.filter(l => this.mkTab === 'all' || lotCategory(l.item) === this.mkTab)
      .sort((a, b) => (b.qty > 0) - (a.qty > 0) || order[lotCategory(a.item)] - order[lotCategory(b.item)] || b.item.rarity - a.item.rarity || a.price - b.price);
    if (!shown.some(l => l.id === this.mkSel)) this.mkSel = shown.length ? shown[0].id : null;
    const list = $('mk-list'); list.innerHTML = '';
    if (!shown.length) list.innerHTML = `<div class="mk-empty">${avail.length ? 'Nenhuma mercadoria nesta categoria.' : 'Estoque esgotado. O mercador traz novidades na próxima renovação.'}</div>`;
    for (const l of shown) {
      const it = l.item, R = RARITY[it.rarity], block = g.lotBlock(l);
      let sub;
      if (it.kind === 'equip') {
        const st = Object.keys(it.stats).slice(0, 3).map(k => statText(k, it.stats[k]));
        if (it.slot === 'weapon') st.unshift(`Dano ${it.dmg} · ${CLASSES[it.cls].name}${it.cls !== p.cls ? ' (outra classe)' : ''}`);
        const req = it.req || 1;
        sub = `${R.name} · ${esc(itemTypeLabel(it))} · <span class="req${req > p.level ? ' no' : ''}">Nível ${req}${req > p.level ? ' (acima do seu)' : ''}</span>${it.mw ? ' · <span style="color:#ffd24a">Obra-prima</span>' : ''}<br><b>${st.map(esc).join(' · ')}</b>`;
      } else sub = `${R.name} · ${esc(itemTypeLabel(it))}<br>${esc(CONSUMABLE[it.id].desc)}`;
      const row = document.createElement('div'); row.className = 'mk-row' + (l.id === this.mkSel ? ' sel' : '') + (l.qty <= 0 ? ' out' : ''); row.dataset.lot = l.id;
      row.innerHTML = `<img src="${iconURL(it.icon, R.color)}" alt=""><div><div class="n" style="color:${R.color}">${esc(it.name)}</div><div class="s">${sub}</div></div><div class="r"><span class="price${p.gold < l.price && l.qty > 0 ? ' no' : ''}">◆ ${fmt(l.price)}</span><span class="q">${l.qty <= 0 ? 'Esgotado' : it.kind === 'equip' ? 'Peça única' : `Estoque: ${l.qty}`}</span></div>`;
      const b = mk(block && block !== 'Mochila cheia' && block !== 'Ouro insuficiente' ? block : 'Comprar', 'btn xs' + (block ? '' : ' primary'), () => { if (g.buyLot(l.id)) this.renderMarket(); });
      b.dataset.buy = l.id; if (block) { b.disabled = true; b.title = block; }
      row.querySelector('.r').appendChild(b);
      row.addEventListener('click', () => { this.mkSel = l.id; this.renderMarket(); });
      list.appendChild(row);
    }
    this.renderMarketDetail();
    this.renderRuneBuyer();
    this.marketClock();
  },
  // comprador de runas: as runas do mapa aberto são vendidas aqui pelo valor cheio
  renderRuneBuyer() {
    const g = this.g, el = $('mk-runes'); if (!el) return;
    const s = g.runeSummary(1);
    if (!s.count) { el.innerHTML = `<span class="mk-runes-t">Comprador de runas</span><span class="muted small">Monstros do mapa aberto (Sobrevivência) deixam runas. Traga-as aqui para vender pelo valor cheio.</span>`; return; }
    el.innerHTML = `<span class="mk-runes-t">Comprador de runas</span><div class="mk-runes-list">${s.list.map(r => `<span class="mk-rune" title="${esc(r.name)}: ◆ ${r.unit} cada"><img src="${iconURL(r.icon, RARITY[r.rarity].color)}" alt=""><b>${r.qty}</b><small>◆ ${fmt(r.unit * r.qty)}</small></span>`).join('')}</div>`;
    el.appendChild(mk(`Vender ${s.count} runa(s) por ◆ ${fmt(s.total)}`, 'btn sm primary', () => { if (g.sellRunes(1, null, 'O mercador')) this.renderMarket(); }));
  },
  renderMarketDetail() {
    const g = this.g, p = g.player, l = g.marketLot(this.mkSel), el = $('mk-detail');
    if (!l) { el.innerHTML = '<div class="muted">Selecione uma mercadoria para ver os detalhes.</div>'; return; }
    const it = l.item, block = g.lotBlock(l);
    let h = itemDetailHTML(it, p, it.kind === 'equip' ? p.equip[it.slot] : undefined).replace(/<div class="price"[^]*?<\/div>$/, '').replace(/<div>Quantidade: \d+<\/div>/, '');
    h += `<div class="mk-why"><div><span>Preço</span><span class="price">◆ ${fmt(l.price)}${it.kind === 'consumable' ? ' / unidade' : ''}</span></div>`;
    if (l.parts) {
      h += `<div><span class="muted">Base (raridade ${RARITY[it.rarity].name.toLowerCase()}, nível de item ${it.ilvl})</span><span>◆ ${fmt(l.parts.base)}</span></div>`;
      h += `<div><span class="muted">Poder dos atributos (${qualityLabel(it.quality || 1).toLowerCase()}, ${Math.round((it.quality || 1) * 100)}% da média)</span><span>×${l.parts.quality.toFixed(2)}</span></div>`;
      if (l.parts.utility !== 1) h += `<div><span class="muted">Utilidade (${it.slot === 'weapon' && it.cls !== p.cls ? 'arma de outra classe' : SLOT_NAME[it.slot].toLowerCase()})</span><span>×${l.parts.utility.toFixed(2)}</span></div>`;
      if (l.parts.special !== 1) h += `<div><span class="muted">Qualidade especial: Obra-prima</span><span>×${l.parts.special.toFixed(2)}</span></div>`;
    }
    h += `<div><span class="muted">Revenda ao comerciante</span><span>◆ ${fmt(it.value)}</span></div>`;
    h += `<div><span class="muted">Disponível</span><span>${l.qty <= 0 ? 'esgotado' : it.kind === 'equip' ? '1 (peça única)' : l.qty + ' unidade(s)'}</span></div></div>`;
    if (block === 'Ouro insuficiente') h += `<div class="it-down" style="margin-top:6px">Faltam ◆ ${fmt(l.price - p.gold)} para comprar.</div>`;
    else if (block === 'Mochila cheia') h += `<div class="it-down" style="margin-top:6px">Mochila cheia (${p.bag.items.length}/${p.bag.size}): libere espaço para comprar.</div>`;
    el.innerHTML = h;
    const b = mk(block || `Comprar por ◆ ${fmt(l.price)}`, 'btn sm' + (block ? '' : ' primary'), () => { if (g.buyLot(l.id)) this.renderMarket(); });
    b.style.marginTop = '10px'; b.id = 'mk-buy'; if (block) b.disabled = true;
    el.appendChild(b);
  },
};
