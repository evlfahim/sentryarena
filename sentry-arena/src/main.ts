import { Game } from './engine/game.js';

// Get the canvas element
const canvas = document.querySelector<HTMLCanvasElement>('canvas');
if (!canvas) {
  throw new Error('Canvas element not found');
}

// Configure the canvas
canvas.width = 960;
canvas.height = 640;

// Create and start the game
const game = new Game(canvas);
game.start();
