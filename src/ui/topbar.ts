import type { KAPLAYCtx, GameObj } from 'kaplay';
import { getCurrentPlayer } from '../state/gameState';
import type { GameState } from '../types';

type K = KAPLAYCtx;
type RGB = [number, number, number];

const PLAYER_COLORS: RGB[] = [[74, 158, 255], [255, 74, 74], [74, 255, 74], [255, 255, 74]];

export function createTopBar(k: K, state: GameState): GameObj {
  const bar = k.add([
    k.pos(0, 0),
    k.fixed(),
    k.z(100),
    'topbar',
  ]);

  bar.onDraw(() => {
    const player = getCurrentPlayer(state);
    const { time } = state;
    const pc = PLAYER_COLORS[state.currentPlayerId] || [255, 255, 255];

    k.drawRect({ pos: k.vec2(0, 0), width: k.width(), height: 40, color: k.rgb(26, 26, 46) });
    k.drawRect({ pos: k.vec2(10, 8), width: 24, height: 24, color: k.rgb(pc[0], pc[1], pc[2]) });
    k.drawText({ text: `P${state.currentPlayerId + 1}`, pos: k.vec2(44, 20), size: 16, anchor: 'left', color: k.rgb(255, 255, 255) });

    const res = player.resources;
    k.drawText({ text: `Iron: ${res.iron}  Oil: ${res.oil}  Tech: ${res.tech}`, pos: k.vec2(120, 20), size: 14, anchor: 'left', color: k.rgb(200, 200, 200) });

    const speedText = time.paused ? 'PAUSED' : `${time.speed}x`;
    k.drawText({ text: `Speed: ${speedText}`, pos: k.vec2(k.width() - 120, 20), size: 14, anchor: 'left', color: k.rgb(200, 200, 200) });

    const gameHours = Math.floor(time.elapsed / (1000 * 60 * 60));
    const gameMins = Math.floor((time.elapsed % (1000 * 60 * 60)) / (1000 * 60));
    k.drawText({ text: `Time: ${gameHours}h ${gameMins}m`, pos: k.vec2(k.width() - 250, 20), size: 14, anchor: 'left', color: k.rgb(200, 200, 200) });
  });

  return bar;
}
