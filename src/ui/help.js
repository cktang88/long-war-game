// Help overlay showing controls

export function createHelp(k) {
  const help = k.add([
    k.pos(k.width() - 10, k.height() - 10),
    k.fixed(),
    k.z(100),
    k.anchor('botright'),
    'help',
  ]);

  help.onDraw(() => {
    const lines = [
      'Controls:',
      'WASD - Pan camera',
      '1-5 - Game speed',
      'Space - Pause',
      'Q/E - Switch player',
      'P - Produce army',
      'Click - Select',
      'Right-click - Move',
    ];

    const lineHeight = 16;
    const padding = 10;
    const width = 160;
    const height = lines.length * lineHeight + padding * 2;

    // Background
    const bg = k.rgb(26, 26, 46);
    bg.a = 0.9;
    k.drawRect({
      pos: k.vec2(-width, -height),
      width: width,
      height: height,
      color: bg,
      radius: 4,
    });

    // Text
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
