/**
 * Entrada do jogador: teclado, mouse e controles de toque (joystick e botões).
 */
import { $ } from './utils.js';

export class Input {
  constructor(game) {
    this.g = game; this.keys = {};
    this.mouse = { x: 0, y: 0, down: false, moved: -1e9, over: false };
    this.joy = { x: 0, y: 0, active: false, id: null, ox: 0, oy: 0 };
    this.touchAttack = false; this.lastTouch = -1e9;
    window.addEventListener('keydown', e => this.onKeyDown(e));
    window.addEventListener('keyup', e => { this.keys[e.code] = false; if (e.code === 'Space' && this.g.state === 'play') e.preventDefault(); });
    // evita que Espaço/Enter acionem botões que ficaram com foco após um clique
    document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('button'); if (b) b.blur(); }, true);
    window.addEventListener('blur', () => this.releaseAll());
    const cv = game.cv;
    cv.addEventListener('mousemove', e => { if (this.recentTouch()) return; this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.moved = performance.now(); this.mouse.over = true; });
    cv.addEventListener('mouseleave', () => { this.mouse.over = false; });
    cv.addEventListener('mousedown', e => {
      game.sound.init(); if (this.recentTouch()) return;
      if (e.button === 0) { this.mouse.down = true; this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.moved = performance.now(); this.mouse.over = true; }
    });
    window.addEventListener('mouseup', e => { if (e.button === 0) this.mouse.down = false; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('touchstart', () => this.markTouch(), { passive: true });
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
    this.setupTouch();
  }
  recentTouch() { return performance.now() - this.lastTouch < 1200; }
  markTouch() { this.lastTouch = performance.now(); this.mouse.over = false; this.mouse.down = false; if (!document.body.classList.contains('touch')) document.body.classList.add('touch'); }
  releaseAll() { this.keys = {}; this.mouse.down = false; this.touchAttack = false; this.joyReset(); }
  onKeyDown(e) {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    this.g.sound.init();
    const c = e.code;
    if (this.g.state === 'play' && document.activeElement && document.activeElement.tagName === 'BUTTON' && (c === 'Space' || c === 'Enter')) document.activeElement.blur();
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(c)) e.preventDefault();
    this.keys[c] = true;
    if (e.repeat) return;
    this.g.onKey(c);
  }
  setupTouch() {
    const zone = $('joy-zone'), base = $('joy-base'), knob = $('joy-knob');
    const R = 50;
    this.joyEls = { zone, base, knob };
    zone.addEventListener('pointerdown', e => {
      e.preventDefault(); this.g.sound.init(); this.markTouch();
      if (this.joy.id !== null) return;
      this.joy.id = e.pointerId; try { zone.setPointerCapture(e.pointerId); } catch (_) { }
      const zr = zone.getBoundingClientRect();
      this.joy.ox = e.clientX; this.joy.oy = e.clientY;
      base.style.left = (e.clientX - zr.left - 60) + 'px'; base.style.top = (e.clientY - zr.top - 60) + 'px'; base.style.bottom = 'auto';
      this.joy.active = true; this.joy.x = this.joy.y = 0; knob.style.transform = 'translate(0px,0px)';
    });
    zone.addEventListener('pointermove', e => {
      if (e.pointerId !== this.joy.id) return;
      let dx = e.clientX - this.joy.ox, dy = e.clientY - this.joy.oy; const d = Math.hypot(dx, dy);
      if (d > R) { dx = dx / d * R; dy = dy / d * R; }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      this.joy.x = d > 7 ? dx / R : 0; this.joy.y = d > 7 ? dy / R : 0;
    });
    const end = e => { if (e.pointerId === this.joy.id) this.joyReset(); };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    const bind = (id, down, up) => {
      const el = $(id);
      el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.g.sound.init(); this.markTouch(); el.classList.add('pressed'); down(); });
      const rel = () => { el.classList.remove('pressed'); if (up) up(); };
      el.addEventListener('pointerup', rel); el.addEventListener('pointercancel', rel); el.addEventListener('pointerleave', rel);
      el.addEventListener('contextmenu', e => e.preventDefault());
    };
    bind('tb-attack', () => { this.touchAttack = true; }, () => { this.touchAttack = false; });
    bind('tb-s1', () => this.g.castSkill(0, 'touch'));
    bind('tb-s2', () => this.g.castSkill(1, 'touch'));
    bind('tb-s3', () => this.g.castSkill(2, 'touch'));
    bind('tb-s4', () => this.g.castUltimate('touch'));
    bind('tb-racial', () => this.g.castRacial('touch'));
    bind('tb-dodge', () => this.g.dodge());
    bind('tb-hp', () => this.g.quickPotion('hp_potion'));
    bind('tb-mp', () => this.g.quickPotion('mp_potion'));
    bind('tb-interact', () => this.g.interact());
  }
  joyReset() {
    this.joy.id = null; this.joy.active = false; this.joy.x = this.joy.y = 0;
    if (this.joyEls) { this.joyEls.knob.style.transform = 'translate(0px,0px)'; const b = this.joyEls.base.style; b.left = ''; b.top = ''; b.bottom = ''; }
  }
  moveVec() {
    let x = 0, y = 0; const k = this.keys;
    if (k.KeyA || k.ArrowLeft) x -= 1; if (k.KeyD || k.ArrowRight) x += 1;
    if (k.KeyW || k.ArrowUp) y -= 1; if (k.KeyS || k.ArrowDown) y += 1;
    if (this.joy.active && (this.joy.x || this.joy.y)) { x = this.joy.x; y = this.joy.y; }
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    return { x, y };
  }
  attackHeld() { return this.mouse.down || !!this.keys.Space || !!this.keys.KeyJ || this.touchAttack; }
  attackSource() { return this.mouse.down ? 'mouse' : this.touchAttack ? 'touch' : 'key'; }
  mouseRecent() { return this.mouse.over && performance.now() - this.mouse.moved < 4000 && !this.recentTouch(); }
}
