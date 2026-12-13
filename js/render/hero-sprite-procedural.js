/**
 * Sprite do herói desenhado em canvas por classe e raça.
 */
import { RACES } from '../character/races.js';
import { easeOut, shade } from '../core/utils.js';
import { FL, circ, ell, fs, ln, rrect, shadow, ss, tri } from './draw-utils.js';

// o.race: raça do herói (proporções do corpo, cor da pele e traços) — só visual, não afeta colisão
export function drawHero(g, cls, o) {
  const t = o.t || 0, walk = o.moving ? Math.sin(t * 14) : 0, aim = o.aim || 0;
  const flip = Math.cos(aim) < 0 ? -1 : 1;
  const behind = Math.sin(aim) < -0.35;
  const RC = RACES[o.race], skin = RC ? RC.skin : '#e0b48a', sc = RC ? RC.scale : [1, 1];
  shadow(g, 11 * sc[0], 12);
  g.save(); g.translate(0, 12); g.scale(sc[0], sc[1]); g.translate(0, -12);
  if (behind) drawHeroWeapon(g, cls, o, flip);
  g.save(); g.scale(flip, 1);
  g.translate(0, o.moving ? -Math.abs(walk) * 1.2 : Math.sin(t * 2.5) * 0.5);
  if (cls === 'warrior') {
    fs(g, '#3a3030'); g.fillRect(-5, 4, 4, 7 + walk * 1.5); g.fillRect(1, 4, 4, 7 - walk * 1.5);
    fs(g, '#241a18'); g.fillRect(-6, 10 + walk * 1.5, 5, 2.5); g.fillRect(1, 10 - walk * 1.5, 5, 2.5);
    fs(g, '#5e1a14'); tri(g, -7, -8, -11, 10, -1, 8);
    fs(g, '#8a8e96'); rrect(g, -7.5, -8, 15, 14, 4);
    fs(g, '#9b2d22'); g.fillRect(-4, -7, 8, 14);
    fs(g, '#d9a441'); g.fillRect(-1, -5, 2, 7); g.fillRect(-3, -3, 6, 2);
    fs(g, '#4a3420'); g.fillRect(-7.5, 2, 15, 2.5);
    fs(g, '#a9aeb6'); ell(g, -7, -6.5, 3.6, 3); ell(g, 7, -6.5, 3.6, 3);
    fs(g, '#9aa0a8'); circ(g, 0, -13, 6.5);
    fs(g, '#c5cad1'); circ(g, -2, -15, 2.3);
    // elmo aberto: o rosto mostra a cor da pele da raça
    fs(g, skin); g.beginPath(); g.moveTo(0.8, -15.6); g.lineTo(6.4, -15.6); g.lineTo(6.4, -9.6); g.quadraticCurveTo(3.4, -7.4, 0.8, -9.4); g.closePath(); g.fill();
    fs(g, '#1a1418'); circ(g, 4.6, -13.2, 0.9);
    fs(g, '#8a9098'); g.fillRect(1.6, -15.8, 1.5, 4.8); g.fillRect(0.4, -16.4, 6.3, 1.4);
    fs(g, '#b8322a'); ell(g, -4, -19, 4.5, 2.2);
    // escudo do Cavaleiro (mão de apoio)
    g.save(); g.translate(-8.5, -1); g.rotate(-0.12);
    fs(g, '#6a6e76'); g.beginPath(); g.moveTo(-4.5, -7); g.lineTo(4.5, -7); g.quadraticCurveTo(4.5, 4, 0, 8); g.quadraticCurveTo(-4.5, 4, -4.5, -7); g.closePath(); g.fill();
    fs(g, '#9b2d22'); g.beginPath(); g.moveTo(-3.3, -5.8); g.lineTo(3.3, -5.8); g.quadraticCurveTo(3.3, 3.2, 0, 6.4); g.quadraticCurveTo(-3.3, 3.2, -3.3, -5.8); g.closePath(); g.fill();
    fs(g, '#d9a441'); g.fillRect(-0.6, -5, 1.2, 10); g.fillRect(-2.6, -2.2, 5.2, 1.2);
    g.restore();
  } else if (cls === 'mage') {
    fs(g, '#1a1420'); ell(g, -3 + walk * 1.5, 11.5, 2.8, 1.6); ell(g, 3 - walk * 1.5, 11.5, 2.8, 1.6);
    fs(g, '#28348a'); g.beginPath(); g.moveTo(-7, -6); g.lineTo(-9.5, 11); g.lineTo(9.5, 11); g.lineTo(7, -6); g.closePath(); g.fill();
    fs(g, '#3a4fbf'); rrect(g, -6.5, -8, 13, 12, 4);
    fs(g, '#d9b350'); g.fillRect(-9.5, 9.5, 19, 1.5); g.fillRect(-0.8, -6, 1.6, 16);
    fs(g, skin); circ(g, 0.5, -12.5, 5.2);
    fs(g, '#e9e9e9'); tri(g, -1, -11, 6, -11, 2, -3.5);
    fs(g, '#1a1418'); circ(g, 3, -13.5, 0.9);
    fs(g, '#28306e'); g.beginPath(); g.moveTo(-8.5, -15); g.lineTo(9, -15); g.lineTo(-1, -27); g.lineTo(-5, -30); g.closePath(); g.fill();
    fs(g, '#d9b350'); g.fillRect(-7.5, -16.5, 15, 2);
  } else {
    fs(g, '#3a2a1c'); g.fillRect(-5, 4, 4, 7 + walk * 1.5); g.fillRect(1, 4, 4, 7 - walk * 1.5);
    fs(g, '#20160e'); g.fillRect(-6, 10 + walk * 1.5, 5, 2.5); g.fillRect(1, 10 - walk * 1.5, 5, 2.5);
    g.save(); g.rotate(-0.45); fs(g, '#6b4423'); g.fillRect(-10, -12, 4.5, 14); fs(g, '#e8e8e8'); g.fillRect(-10, -15, 1.4, 3); g.fillRect(-7.5, -15, 1.4, 3); g.restore();
    fs(g, '#2c4a28'); tri(g, -7, -8, -10, 8, 0, 6);
    fs(g, '#3d6b34'); rrect(g, -6.5, -8, 13, 14, 4);
    fs(g, '#5a3a1e'); g.fillRect(-6.5, 1.5, 13, 2.5); g.fillRect(-5, -7, 2, 9);
    fs(g, skin); circ(g, 0.5, -12.5, 5);
    fs(g, '#1a1418'); circ(g, 3, -13, 0.9);
    fs(g, '#355c2e'); g.beginPath(); g.arc(-0.5, -13, 6.8, Math.PI * 0.72, Math.PI * 2.12); g.lineTo(-4, -6); g.closePath(); g.fill();
    fs(g, '#2c4a28'); tri(g, -6, -15, -11, -9, -4, -10);
  }
  if (RC) drawRaceFeatures(g, RC.id, cls, skin);
  g.restore();
  if (!behind) drawHeroWeapon(g, cls, o, flip);
  g.restore();
}

// traços de cada raça desenhados por cima da classe (orelhas, presas, barba, chifres)
export function drawRaceFeatures(g, race, cls, skin) {
  const helm = cls === 'warrior', hy = helm ? -13 : -12.5;
  if (race === 'elf') {
    fs(g, skin); tri(g, -3.5, hy - 1.5, -11, hy - 7.5, -2.5, hy + 2);
    fs(g, shade(skin, -0.25)); tri(g, -4.5, hy - 0.5, -9, hy - 5, -3.5, hy + 1);
  } else if (race === 'troll') {
    fs(g, skin); tri(g, -4, hy - 1, -11.5, hy + 1, -4, hy + 3);
    if (!helm) { fs(g, '#4f7a3e'); circ(g, 3.5, hy + 1.2, 1.3); }
    fs(g, '#f2ead2'); tri(g, 1.6, hy + 3.6, 2.6, hy + 0.6, 3.4, hy + 3.6); tri(g, 4.2, hy + 3.4, 5, hy + 0.8, 5.8, hy + 3.2);
    fs(g, '#3a5a2a'); g.fillRect(-2.5, hy - 7.5 - (helm ? 0 : 0.5), 3, 2.2);
  } else if (race === 'ogre') {
    fs(g, skin); ell(g, 1, hy + 3.6, 4.6, 2.4);
    fs(g, '#f2ead2'); tri(g, -1.2, hy + 3, -0.4, hy + 0.2, 0.6, hy + 3); tri(g, 3, hy + 3, 3.8, hy + 0.2, 4.8, hy + 3);
    fs(g, '#5a2a1a'); g.fillRect(-2, hy + 1.6, 1.2, 0.8);
  } else if (race === 'dwarf') {
    fs(g, '#7a3e1c'); g.beginPath(); g.moveTo(-4.2, hy + 2.5); g.lineTo(6, hy + 2.5); g.lineTo(4.6, hy + 10.5); g.lineTo(1, hy + 13); g.lineTo(-2.6, hy + 9.5); g.closePath(); g.fill();
    fs(g, '#a0562a'); g.fillRect(-1.5, hy + 3.5, 1.2, 6); g.fillRect(1.8, hy + 3.5, 1.2, 7);
    fs(g, '#d9a441'); g.fillRect(0, hy + 10.2, 2.4, 1.4);
  } else if (race === 'viking') {
    fs(g, '#e3c06a'); g.beginPath(); g.moveTo(-3, hy + 2.6); g.lineTo(5.8, hy + 2.6); g.lineTo(3.6, hy + 8.5); g.lineTo(-1, hy + 8); g.closePath(); g.fill();
    fs(g, '#c99a3e'); g.fillRect(0.8, hy + 4, 1.1, 6.5); fs(g, '#d9a441'); g.fillRect(0.4, hy + 9.8, 1.9, 1.3);
    if (helm) {
      fs(g, '#efe6cf'); g.beginPath(); g.moveTo(-5.5, hy - 3); g.quadraticCurveTo(-11, hy - 5, -10, hy - 12); g.quadraticCurveTo(-8.5, hy - 7, -4.5, hy - 5.5); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(5.5, hy - 3); g.quadraticCurveTo(11, hy - 5, 10, hy - 12); g.quadraticCurveTo(8.5, hy - 7, 4.5, hy - 5.5); g.closePath(); g.fill();
    } else { fs(g, '#e3c06a'); g.fillRect(-5.5, hy - 2, 2.2, 7); }
  }
}

export function drawHeroWeapon(g, cls, o, flip) {
  const aim = o.aim || 0;
  g.save(); g.translate(flip * 6, -2);
  if (cls === 'warrior') {
    let a = aim + 0.55 * flip * (Math.abs(Math.cos(aim)) > 0.3 ? 1 : 0);
    if (o.swing >= 0) { const arc = o.big ? 2.8 : 2.1; a = aim + (-arc / 2 + arc * easeOut(o.swing)) * (o.dir || 1); }
    g.rotate(a);
    fs(g, '#5a3a1e'); g.fillRect(-3, -1.5, 6, 3);
    fs(g, '#d9a441'); g.fillRect(3, -5, 2.5, 10);
    fs(g, '#e3e7ee'); g.beginPath(); g.moveTo(5.5, -2.3); g.lineTo(23, -2.3); g.lineTo(27.5, 0); g.lineTo(23, 2.3); g.lineTo(5.5, 2.3); g.closePath(); g.fill();
    fs(g, '#9aa1ad'); g.fillRect(6, -0.5, 17, 1);
  } else if (cls === 'mage') {
    g.rotate(aim);
    fs(g, '#6b4423'); g.fillRect(-8, -1.5, 29, 3);
    fs(g, '#d9b350'); g.fillRect(18, -2.5, 2, 5);
    if (!FL) { const gr = g.createRadialGradient(24, 0, 0, 24, 0, 10); gr.addColorStop(0, 'rgba(150,210,255,.9)'); gr.addColorStop(1, 'rgba(80,140,255,0)'); g.fillStyle = gr; g.fillRect(14, -10, 20, 20); }
    fs(g, '#bfe3ff'); circ(g, 24, 0, 4); fs(g, '#ffffff'); circ(g, 23, -1, 1.5);
  } else {
    g.rotate(aim);
    const pull = o.swing >= 0 ? (1 - o.swing) * 4 : 0;
    ss(g, '#7a4a22', 2.6); g.beginPath(); g.arc(2, 0, 11, -1.25, 1.25); g.stroke();
    const ex = 2 + Math.cos(1.25) * 11, ey = Math.sin(1.25) * 11;
    ss(g, '#e8e0c8', 0.8); g.beginPath(); g.moveTo(ex, -ey); g.lineTo(ex - 4 - pull, 0); g.lineTo(ex, ey); g.stroke();
    if (o.swing < 0) { ss(g, '#d9cfb4', 1.2); ln(g, ex - 4, 0, 16, 0); fs(g, '#c7ccd4'); tri(g, 15, -2, 19, 0, 15, 2); }
  }
  g.restore();
}
