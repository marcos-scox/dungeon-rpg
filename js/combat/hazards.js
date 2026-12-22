/**
 * Perigos de chão e magias persistentes dos reinos: chamas que queimam (e cortam a cura),
 * correnteza, redemoinho que puxa, tornado, pedra arremessada e o selo da arena dos Guardiões.
 */
import { TAU, clamp, dist, rand } from '../core/utils.js';

const inRect = (px, py, h) => {   // ponto dentro do retângulo girado (origem h.x/h.y, direção h.a, comprimento h.len, largura h.w)
  const dx = px - h.x, dy = py - h.y, c = Math.cos(h.a), s = Math.sin(h.a);
  const along = dx * c + dy * s, across = -dx * s + dy * c;
  return along >= 0 && along <= h.len && Math.abs(across) <= h.w / 2;
};

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const hazardMethods = {
  spawnHazard(h) {
    if (!this.hazards) this.hazards = [];
    if (this.hazards.length > 120) { const i = this.hazards.findIndex(q => q.type !== 'arena'); if (i >= 0) this.hazards.splice(i, 1); }   // o selo da arena nunca é descartado
    h.t = h.t != null ? h.t : 3; h.max = h.max || h.t; h.tick = h.tick || 0; h.age = 0;
    this.hazards.push(h);
    return h;
  },
  playerDodging() { const p = this.player; return p.iframes > 0 && (p.dodge || p.dash); },
  updateHazards(dt) {
    const list = this.hazards; if (!list || !list.length) return;
    const p = this.player, alive = !p.dead;
    for (const h of list) {
      h.t -= dt; h.age += dt; h.tick -= dt;
      if (h.follow) { if (h.follow.dead) h.t = Math.min(h.t, 0.25); else { h.x = h.follow.x; h.y = h.follow.y; } }
      switch (h.type) {
        case 'flames': {   // chão em chamas: dano contínuo, queimadura e "corta cura"
          if (Math.random() < dt * (h.r / 6)) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * h.r; this.particle(h.x + Math.cos(a) * r, h.y + Math.sin(a) * r * 0.7, rand(-6, 6), rand(-55, -25), rand(0.35, 0.7), rand(2, 4), Math.random() < 0.5 ? '#ff6a1a' : '#ffc04a'); }
          if (alive && h.tick <= 0 && dist(p.x, p.y, h.x, h.y) < h.r + p.r * 0.5) {
            h.tick = 0.45;
            this.damagePlayer(h.dps * 0.45, { name: h.name || 'Chamas de Ignara' }, { noCrit: true, quiet: true, iframes: 0.05, burn: 1.6, scorch: h.scorch || 3 });
          }
          break;
        }
        case 'current': {   // correnteza: lentidão forte e empurrão ao longo da corrente
          if (Math.random() < dt * 30) { const k = Math.random(), off = rand(-h.w / 2, h.w / 2); this.particle(h.x + Math.cos(h.a) * h.len * k - Math.sin(h.a) * off, h.y + Math.sin(h.a) * h.len * k + Math.cos(h.a) * off, Math.cos(h.a) * 140, Math.sin(h.a) * 140, 0.45, 2.4, 'rgba(190,255,245,.8)'); }
          if (alive && !this.playerDodging() && inRect(p.x, p.y, h)) {
            p.st.slow = Math.max(p.st.slow, 0.45 * (1 - p.res)); p.st.pulled = 0.25;
            this.move(p, Math.cos(h.a) * h.push * dt, Math.sin(h.a) * h.push * dt);
            if (h.tick <= 0) { h.tick = 0.6; this.damagePlayer(h.dps * 0.6, { name: h.name || 'Correnteza' }, { noCrit: true, quiet: true, iframes: 0.05 }); }
          }
          break;
        }
        case 'vortex': {   // redemoinho: puxa o herói para o centro (para perto do monstro)
          if (Math.random() < dt * 40) { const a = rand(0, TAU), r = rand(h.r * 0.2, h.r); this.particle(h.x + Math.cos(a) * r, h.y + Math.sin(a) * r * 0.75, -Math.sin(a) * 120 - Math.cos(a) * 40, Math.cos(a) * 90 - Math.sin(a) * 30, 0.4, 2.6, 'rgba(160,250,240,.85)'); }
          const d = dist(p.x, p.y, h.x, h.y);
          if (alive && d < h.r && d > 6) {
            p.st.pulled = 0.25;
            const k = h.pull * (0.45 + 0.55 * (1 - d / h.r)) * (this.playerDodging() ? 0.3 : 1), a = Math.atan2(h.y - p.y, h.x - p.x);
            this.move(p, (Math.cos(a) * k + Math.cos(a + Math.PI / 2) * k * 0.35) * dt, (Math.sin(a) * k + Math.sin(a + Math.PI / 2) * k * 0.35) * dt);
            if (h.tick <= 0 && d < h.r * 0.4) { h.tick = 0.5; this.damagePlayer(h.dps * 0.5, h.src || { name: 'Redemoinho' }, { noCrit: true, quiet: true, iframes: 0.05, slow: 0.6 }); }
          }
          break;
        }
        case 'tornado': {   // tornado: persegue o herói devagar, arremessa e machuca ao tocar
          const want = Math.atan2(p.y - h.y, p.x - h.x), cur = Math.atan2(h.vy, h.vx);
          let da = want - cur; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
          const na = cur + clamp(da, -h.homing * dt, h.homing * dt);
          h.vx = Math.cos(na) * h.speed; h.vy = Math.sin(na) * h.speed;
          const nx = h.x + h.vx * dt, ny = h.y + h.vy * dt, D = this.dungeon;
          if (D.solidAt(nx, h.y)) h.vx *= -1; else h.x = nx;
          if (D.solidAt(h.x, ny)) h.vy *= -1; else h.y = ny;
          h.spin = (h.spin || 0) + dt * 14; h.hitCd = (h.hitCd || 0) - dt;
          if (Math.random() < dt * 25) this.particle(h.x + rand(-h.r, h.r), h.y + rand(-4, 4), rand(-30, 30), rand(-70, -30), 0.5, rand(2, 3.5), 'rgba(220,245,255,.75)');
          if (alive && h.hitCd <= 0 && dist(p.x, p.y, h.x, h.y) < h.r + p.r && !this.playerDodging()) {
            h.hitCd = 0.9; const a = Math.atan2(p.y - h.y, p.x - h.x) + 0.9;
            if (this.damagePlayer(h.dmg, h.src || { name: 'Tornado' }, { knock: 380, ang: a, slow: 0.7 })) { this.shake(5); this.sound.play('dash'); }
          }
          break;
        }
        case 'lob': {   // pedra arremessada em arco: cai no alvo marcado e causa dano em área
          if (h.t <= 0 && !h.landed) {
            h.landed = true;
            this.dust(h.tx, h.ty, 14, h.dustColor || '#8a7a6a'); this.shake(4); this.sound.play('quake');
            this.effects.push({ type: 'ring', x: h.tx, y: h.ty, r0: 6, r1: h.r, t: 0.3, max: 0.3, color: h.color || '#c9a26a', w: 7, light: 0 });
            if (alive && dist(p.x, p.y, h.tx, h.ty) < h.r + p.r && !this.playerDodging()) this.damagePlayer(h.dmg, h.src || { name: 'Pedra Arremessada' }, { knock: 220, ang: Math.atan2(p.y - h.ty, p.x - h.tx) });
            if (h.onLand) h.onLand(h);
          }
          break;
        }
        case 'arena': {   // selo da arena do Guardião: o herói não sai enquanto o Guardião viver
          if (h.boss && h.boss.dead) { h.t = 0; break; }
          h.t = Math.max(h.t, 1);
          const d = dist(p.x, p.y, h.x, h.y), lim = h.r - p.r - 2;
          if (alive && d > lim) {
            const a = Math.atan2(p.y - h.y, p.x - h.x), tx = h.x + Math.cos(a) * lim, ty = h.y + Math.sin(a) * lim;
            this.move(p, tx - p.x, ty - p.y); p.kb.x *= 0.3; p.kb.y *= 0.3; if (p.dash) p.dash = null; if (p.dodge) p.dodge = null;
            if (this.time - (h.msgT || -9) > 3) { h.msgT = this.time; this.toast('O selo do santuário impede a fuga: derrote o Guardião!', 'warn'); }
          }
          break;
        }
      }
    }
    if (list.some(h => h.t <= 0)) this.hazards = list.filter(h => h.t > 0);
  },
  drawHazards(g, layer) {
    const list = this.hazards; if (!list) return;
    for (const h of list) if ((h.type === 'tornado' || h.type === 'lob') === (layer === 'top')) this.drawHazard(g, h);
  },
  drawHazard(g, h) {
    const t = this.time, fade = clamp(h.t / 0.4, 0, 1) * clamp(h.age / 0.2, 0, 1);
    g.save();
    switch (h.type) {
      case 'flames': {
        g.globalAlpha = fade;
        const gr = g.createRadialGradient(h.x, h.y, 2, h.x, h.y, h.r);
        gr.addColorStop(0, 'rgba(255,190,70,.55)'); gr.addColorStop(0.55, 'rgba(255,90,30,.38)'); gr.addColorStop(1, 'rgba(120,20,10,0)');
        g.fillStyle = gr; g.beginPath(); g.ellipse(h.x, h.y, h.r, h.r * 0.72, 0, 0, TAU); g.fill();
        g.globalCompositeOperation = 'lighter';
        const n = Math.max(3, Math.round(h.r / 9));
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU + h.x * 0.01, rr = h.r * (0.25 + ((i * 37) % 7) / 10), fx = h.x + Math.cos(a) * rr, fy = h.y + Math.sin(a) * rr * 0.7;
          const fh = 9 + Math.sin(t * 10 + i * 1.7) * 3;
          g.fillStyle = i % 2 ? 'rgba(255,120,40,.75)' : 'rgba(255,210,90,.7)';
          g.beginPath(); g.moveTo(fx - 4, fy); g.quadraticCurveTo(fx - 3, fy - fh * 0.6, fx, fy - fh); g.quadraticCurveTo(fx + 3, fy - fh * 0.6, fx + 4, fy); g.closePath(); g.fill();
        }
        break;
      }
      case 'current': {
        g.globalAlpha = fade * 0.9; g.translate(h.x, h.y); g.rotate(h.a);
        g.fillStyle = 'rgba(60,170,190,.22)'; g.fillRect(0, -h.w / 2, h.len, h.w);
        g.strokeStyle = 'rgba(190,255,245,.55)'; g.lineWidth = 2;
        const off = (t * 160) % 40;
        for (let x = -40 + off; x < h.len; x += 40) for (let y = -h.w / 2 + 10; y < h.w / 2; y += 18) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 5, x + 20, y); g.stroke(); }
        g.strokeStyle = 'rgba(160,240,235,.5)'; g.setLineDash([10, 8]); g.lineDashOffset = -t * 60; g.strokeRect(0, -h.w / 2, h.len, h.w); g.setLineDash([]);
        break;
      }
      case 'vortex': {
        g.globalAlpha = fade; g.translate(h.x, h.y); g.scale(1, 0.75);
        const gr = g.createRadialGradient(0, 0, 4, 0, 0, h.r);
        gr.addColorStop(0, 'rgba(20,70,90,.5)'); gr.addColorStop(0.7, 'rgba(60,170,190,.18)'); gr.addColorStop(1, 'rgba(60,170,190,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, h.r, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(190,255,245,.6)'; g.lineWidth = 2.2;
        for (let i = 0; i < 4; i++) { g.beginPath(); for (let k = 0; k <= 30; k++) { const q = k / 30, a = -t * 5 + i * TAU / 4 + q * 5, r = h.r * (1 - q * 0.9); if (k) g.lineTo(Math.cos(a) * r, Math.sin(a) * r); else g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }
        break;
      }
      case 'tornado': {
        g.globalAlpha = fade; g.translate(h.x, h.y);
        g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, 4, h.r * 1.1, h.r * 0.4, 0, 0, TAU); g.fill();
        for (let i = 0; i < 7; i++) {
          const y = -i * 7, w = h.r * (0.45 + i * 0.16), wob = Math.sin(h.spin * 0.7 + i) * 3;
          g.strokeStyle = `rgba(225,248,255,${0.75 - i * 0.06})`; g.lineWidth = 2.6;
          g.beginPath(); g.ellipse(wob, y, w, w * 0.32, 0, h.spin + i, h.spin + i + 4.4); g.stroke();
        }
        break;
      }
      case 'lob': {
        const k = clamp(1 - h.t / h.max, 0, 1);
        g.fillStyle = `rgba(255,60,30,${0.12 + 0.18 * k})`; g.beginPath(); g.arc(h.tx, h.ty, h.r, 0, TAU); g.fill();
        g.strokeStyle = `rgba(255,110,60,${0.45 + Math.sin(this.realTime * 18) * 0.2})`; g.lineWidth = 2; g.beginPath(); g.arc(h.tx, h.ty, h.r, 0, TAU); g.stroke();
        g.fillStyle = 'rgba(255,80,40,.25)'; g.beginPath(); g.arc(h.tx, h.ty, h.r * k, 0, TAU); g.fill();
        if (!h.landed) {
          const x = h.sx + (h.tx - h.sx) * k, y = h.sy + (h.ty - h.sy) * k, z = Math.sin(k * Math.PI) * h.arc;
          g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y, 7, 3, 0, 0, TAU); g.fill();
          g.translate(x, y - z); g.rotate(k * 9);
          g.fillStyle = '#4e4338'; g.beginPath(); g.arc(0, 0, h.size || 8, 0, TAU); g.fill();
          g.fillStyle = '#8f7e6c'; g.beginPath(); g.arc(-2, -2, (h.size || 8) * 0.5, 0, TAU); g.fill();
        }
        break;
      }
      case 'arena': {
        const pulse = 0.55 + Math.sin(t * 3) * 0.2;
        g.strokeStyle = h.color || '#ffe39b'; g.globalAlpha = pulse; g.lineWidth = 4;
        g.setLineDash([18, 10]); g.lineDashOffset = -t * 40; g.beginPath(); g.arc(h.x, h.y, h.r, 0, TAU); g.stroke(); g.setLineDash([]);
        g.globalAlpha = 0.12; g.lineWidth = 16; g.beginPath(); g.arc(h.x, h.y, h.r, 0, TAU); g.stroke();
        g.globalAlpha = pulse; g.fillStyle = h.color || '#ffe39b';
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * 0.3; g.save(); g.translate(h.x + Math.cos(a) * h.r, h.y + Math.sin(a) * h.r); g.rotate(a); g.fillRect(-2, -6, 4, 12); g.fillRect(-6, -2, 12, 4); g.restore(); }
        break;
      }
    }
    g.restore();
  },
};
