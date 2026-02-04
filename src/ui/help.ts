import type { KAPLAYCtx, GameObj } from "kaplay";

type K = KAPLAYCtx;

export function createHelp(k: K): GameObj {
  const help = k.add([
    k.pos(k.width() - 10, k.height() - 10),
    k.fixed(),
    k.z(100),
    k.anchor("botright"),
    "help",
  ]);

  help.onDraw(() => {
    const lines = [
      "Controls:",
      "WASD - Pan camera",
      "Up/Down - Game speed",
      "Space - Pause",
      "1-9 - Switch player",
      "P - Produce army",
      "Click - Select",
      "Right-click - Move",
    ];

    const lineHeight = 16;
    const padding = 10;
    const width = 160;
    const height = lines.length * lineHeight + padding * 2;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const bg = k.rgb(26, 26, 46) as any;
    // bg.a = 0.9;
    k.drawRect({
      pos: k.vec2(-width, -height),
      width: width,
      height: height,
      color: bg,
      radius: 4,
    });

    lines.forEach((line, i) => {
      k.drawText({
        text: line,
        pos: k.vec2(-width + padding, -height + padding + i * lineHeight),
        size: 12,
        color: i === 0 ? k.rgb(255, 255, 255) : k.rgb(170, 170, 170),
      });
    });
  });

  return help;
}
