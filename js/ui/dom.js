/**
 * Criação de botões com som de clique.
 */
// som de clique dos botões: definido pela UI ao iniciar (evita depender de uma variável global do jogo)
export let uiSound = null;

export function setUiSound(sound) { uiSound = sound; }

export function mk(label, cls, fn) {
  const b = document.createElement('button'); b.className = cls; b.textContent = label;
  b.addEventListener('click', e => { e.stopPropagation(); if (uiSound) { uiSound.init(); uiSound.play('click'); } fn(); });
  return b;
}
