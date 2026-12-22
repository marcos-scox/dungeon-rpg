/**
 * Projéteis do herói e dos inimigos: disparo, colisão e explosões.
 */
import { TAU, angDiff, chance, dist, rand } from '../core/utils.js';

export const PROJ_COLORS = { snipe: '#ffd24a', arcane: '#9fd0ff', arrow: '#d9cfb4', pierce: '#8fffd0', arrowE: '#d9cfb4', efire: '#ff8a2a', bone: '#6fe3ff', web: '#eeeeee', venom: '#b6ff5a', dark: '#c77dff', rock: '#a08a6a', fireball: '#ff7a2a', fireballE: '#ff6a1a', water: '#7ff5e0', airball: '#d8f6ff', windblade: '#c8f0ff', bubble: '#a4fff0' };

export const PROJ_NAMES = { arrowE: 'Flecha de Esqueleto', efire: 'Fogo Demoníaco', bone: 'Ossos Amaldiçoados', web: 'Teia Venenosa', venom: 'Veneno', dark: 'Energia Sombria', rock: 'Pedra Arremessada', fireballE: 'Bola de Fogo', water: 'Jato de Água', airball: 'Esfera de Vento', windblade: 'Lâmina de Vento', bubble: 'Bolha da Maré' };

const NO_FX = {};

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const projectileMethods = {
  // ------------------------------------------------------------ projéteis, efeitos, partículas
  // o.fx: extras das habilidades — knock, stun, slow, necro, color, trail, homing + seek/target, onHit(e), noEcho, ghost, rope
  shoot(o) {
    const pr = { x: o.x, y: o.y, vx: Math.cos(o.a) * o.speed, vy: Math.sin(o.a) * o.speed, a: o.a, r: o.r, dmg: o.dmg, crit: o.crit, owner: o.owner, kind: o.kind, life: o.life, max: o.life, explode: o.explode || 0, burn: o.burn || 0, mark: o.mark || 0, pierce: o.pierce || 0, hitSet: o.pierce ? new Set() : null, fx: o.fx || null };
    this.projectiles.push(pr);
    if (o.owner === 'p' && !(o.fx && o.fx.noEcho)) this.player.echoShot(o);   // Caçador Fantasma
    return pr;
  },
  // o: r (raio), slow, src (quem atirou: nome e crítico), knock (empurrão), explode (raio da explosão), patch (deixa chamas),
  // burn (queimadura), scorch (corta cura), life, pierceWalls
  enemyShot(x, y, a, speed, dmg, kind, o) {
    o = o || {};
    const pr = { x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, a, r: o.r || 6, dmg, owner: 'e', kind, life: o.life || 3.2, max: o.life || 3.2, slow: o.slow || 0, poison: kind === 'venom' ? 2.5 : (kind === 'web' ? 1.5 : 0), spin: rand(0, TAU) };
    if (o.src) { pr.src = o.src; pr.name = o.src.name; }
    if (o.knock) pr.knock = o.knock;
    if (o.explode) pr.eExplode = o.explode;
    if (o.patch) pr.patch = o.patch;
    if (o.burn) pr.burn = o.burn;
    if (o.scorch) pr.scorch = o.scorch;
    if (o.pierceWalls) pr.pierceWalls = true;
    this.projectiles.push(pr);
    return pr;
  },
  updateProjectiles(dt) {
    const D = this.dungeon, p = this.player;
    for (const pr of this.projectiles) {
      if (pr.dead) continue;
      const F = pr.fx || NO_FX;
      if (F.homing) this.steerShot(pr, F, dt);
      pr.life -= dt; if (pr.spin !== undefined) pr.spin += dt * 12;
      const nx = pr.x + pr.vx * dt, ny = pr.y + pr.vy * dt;
      if (D.solidAt(nx, ny) && !(pr.pierceWalls && D.inb && D.inb(Math.floor(nx / 32), Math.floor(ny / 32)))) { pr.dead = true; this.impact(pr); continue; }
      pr.x = nx; pr.y = ny;
      const k = pr.kind;
      if (F.trail) { if (Math.random() < 0.8) this.particle(pr.x + rand(-3, 3), pr.y + rand(-3, 3), rand(-12, 12), rand(-12, 12), rand(0.25, 0.45), rand(2, 3.5), F.trail); }
      if (k === 'fireballE') { if (Math.random() < 0.95) this.particle(pr.x, pr.y, rand(-25, 25) - pr.vx * 0.08, rand(-25, 25) - pr.vy * 0.08, rand(0.25, 0.5), rand(2.5, 5), chance(0.5) ? '#ff5a1a' : '#ffc04a'); }
      else if (k === 'water' || k === 'bubble') { if (Math.random() < 0.5) this.particle(pr.x, pr.y, rand(-15, 15), rand(-15, 15), 0.3, 2.2, '#bffcf0'); }
      else if (k === 'airball' || k === 'windblade') { if (Math.random() < 0.6) this.particle(pr.x + rand(-pr.r, pr.r) * 0.6, pr.y + rand(-pr.r, pr.r) * 0.6, -pr.vx * 0.1, -pr.vy * 0.1, 0.35, 2.4, 'rgba(230,250,255,.8)'); }
      else if (k === 'fireball' || k === 'efire') { if (Math.random() < 0.9) this.particle(pr.x, pr.y, rand(-20, 20) - pr.vx * 0.05, rand(-20, 20) - pr.vy * 0.05, rand(0.2, 0.4), rand(2, 4), chance(0.5) ? '#ff8a2a' : '#ffd24a'); }
      else if (k === 'arcane') { if (Math.random() < 0.5) this.particle(pr.x, pr.y, 0, 0, 0.25, 2.5, '#9fd0ff'); }
      else if (k === 'pierce') this.particle(pr.x, pr.y, 0, 0, 0.3, 3, '#8fffd0');
      else if (k === 'snipe') this.particle(pr.x, pr.y, 0, 0, 0.35, 2.5, '#ffd24a');
      else if ((k === 'dark' || k === 'bone' || k === 'venom') && Math.random() < 0.3) this.particle(pr.x, pr.y, 0, 0, 0.3, 2, PROJ_COLORS[k]);
      if (pr.owner === 'p') {
        for (const e of this.enemies) {
          if (e.dead || e.alpha < 0.3 || (pr.hitSet && pr.hitSet.has(e))) continue;
          const rr = e.r + pr.r; if (Math.abs(e.x - pr.x) > rr + 6 || Math.abs(e.y - 4 - pr.y) > rr + 6) continue;
          if (dist(e.x, e.y - 4, pr.x, pr.y) < rr) {
            if (pr.explode) { pr.dead = true; this.impact(pr); break; }
            this.hitEnemy(e, pr.dmg, { crit: pr.crit, knock: F.knock != null ? F.knock : 60, ang: pr.a, mark: pr.mark, stun: F.stun, slow: F.slow, burn: pr.burn });
            if (F.necro && !e.dead) this.hitEnemy(e, p.rollDmg(F.necro).dmg * (F.ghost ? 0.45 : 1), { dot: true, color: '#7dffca' });
            if (F.onHit) F.onHit(e);
            if (pr.hitSet) { pr.hitSet.add(e); this.sparks(pr.x, pr.y, F.color || '#8fffd0', 4); }
            else { pr.dead = true; this.impact(pr); break; }
          }
        }
      } else if (!p.dead && dist(p.x, p.y - 4, pr.x, pr.y) < p.r + pr.r - 1) {
        if (!(p.iframes > 0 && (p.dodge || p.dash)) && (pr.eExplode || this.damagePlayer(pr.dmg, pr, { slow: pr.slow, poison: pr.poison, knock: pr.knock || 0, ang: pr.a, burn: pr.burn, scorch: pr.scorch }))) { pr.dead = true; this.impact(pr); }
      }
      if (!pr.dead && pr.life <= 0) { pr.dead = true; if (pr.explode || pr.eExplode || pr.patch) this.impact(pr); }
    }
    if (this.projectiles.some(q => q.dead)) this.projectiles = this.projectiles.filter(q => !q.dead);
  },
  // projéteis que perseguem: viram aos poucos na direção do alvo
  steerShot(pr, F, dt) {
    let e = F.target; if (!e || e.dead) e = F.target = this.nearestEnemy(pr.x, pr.y, F.seek || 260); if (!e) return;
    const want = Math.atan2(e.y - 4 - pr.y, e.x - pr.x), d = angDiff(pr.a, want), sp = Math.hypot(pr.vx, pr.vy); pr.a += Math.max(-F.homing * dt, Math.min(F.homing * dt, d));
    pr.vx = Math.cos(pr.a) * sp; pr.vy = Math.sin(pr.a) * sp;
  },
  impact(pr) {
    if (pr.owner === 'e' && (pr.eExplode || pr.patch)) {   // magias inimigas que explodem e/ou deixam chamas no chão
      const R = pr.eExplode || 0, p = this.player;
      if (R) {
        this.explosionFx(pr.x, pr.y, R, PROJ_COLORS[pr.kind] || '#ff7a2a'); this.sound.play('explode'); this.shake(4);
        if (!p.dead && dist(p.x, p.y, pr.x, pr.y) < R + p.r && !(p.iframes > 0 && (p.dodge || p.dash))) this.damagePlayer(pr.dmg, pr, { knock: pr.knock || 160, ang: Math.atan2(p.y - pr.y, p.x - pr.x), burn: pr.burn, scorch: pr.scorch });
      }
      if (pr.patch && this.spawnHazard) this.spawnHazard(Object.assign({ type: 'flames', x: pr.x, y: pr.y }, pr.patch));
      return;
    }
    if (pr.explode) {
      const F = pr.fx || NO_FX;
      this.explosionFx(pr.x, pr.y, pr.explode, F.color || '#ff7a2a'); if (!F.quietBlast) { this.sound.play(F.sound || 'explode'); this.shake(5); }
      for (const e of this.enemies.slice()) {
        if (e.dead) continue; const d = dist(e.x, e.y, pr.x, pr.y);
        if (d < pr.explode + e.r && this.dungeon.los(pr.x, pr.y, e.x, e.y)) this.hitEnemy(e, pr.dmg * (d < pr.explode * 0.5 ? 1 : 0.75), { crit: pr.crit, burn: pr.burn, stun: F.stun, slow: F.slow, mark: pr.mark, knock: F.knock != null ? F.knock : 150, ang: Math.atan2(e.y - pr.y, e.x - pr.x) });
      }
      return;
    }
    this.sparks(pr.x - pr.vx * 0.012, pr.y - pr.vy * 0.012, (pr.fx && pr.fx.color) || PROJ_COLORS[pr.kind] || '#ffffff', 5);
  },
};
