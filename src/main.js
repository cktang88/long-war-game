// Main entry point
import kaplay from 'kaplay';
import { gameScene } from './scenes/game.js';

// Initialize Kaplay - let it create its own canvas
const k = kaplay({
  width: window.innerWidth,
  height: window.innerHeight,
  background: [26, 26, 46],
  global: false,
  stretch: true,
  letterbox: false,
});

// Start game scene
gameScene(k);

console.log('Long War started!');
console.log('Controls:');
console.log('  1-5: Change game speed');
console.log('  Space: Pause/unpause');
console.log('  Q/E: Switch player');
console.log('  WASD: Pan camera');
console.log('  Click: Select hex/army');
console.log('  Right-click: Move selected army');
console.log('  P: Produce army at selected city');
