/**
 * Ponto de entrada: cria o jogo quando a página carrega.
 */
import { Game } from './core/game.js';

const game = new Game();
// gancho de depuração: permite inspecionar o jogo pelo console do navegador (ex.: game.player)
window.game = game;
