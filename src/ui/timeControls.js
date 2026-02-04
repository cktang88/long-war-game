// Time controls UI - speed slider and pause

const SPEEDS = [1, 10, 100, 1000, 10000];

export function createTimeControls(k, state) {
  const controls = k.add([
    k.pos(k.width() - 300, k.height() - 60),
    k.fixed(),
    k.z(100),
    'timecontrols',
  ]);

  controls.onDraw(() => {
    const { time } = state;

    // Background
    const bg = k.rgb(26, 26, 46);
    bg.a = 0.9;
    k.drawRect({
      pos: k.vec2(0, 0),
      width: 290,
      height: 50,
      color: bg,
      radius: 4,
    });

    // Speed buttons
    SPEEDS.forEach((speed, i) => {
      const x = 10 + i * 50;
      const isActive = time.speed === speed && !time.paused;

      k.drawRect({
        pos: k.vec2(x, 10),
        width: 45,
        height: 30,
        color: isActive ? k.rgb(74, 158, 255) : k.rgb(58, 58, 90),
        radius: 4,
      });
      k.drawText({
        text: `${speed}x`,
        pos: k.vec2(x + 22, 25),
        size: 12,
        anchor: 'center',
        color: k.rgb(255, 255, 255),
      });
    });

    // Pause indicator
    if (time.paused) {
      k.drawText({
        text: 'PAUSED',
        pos: k.vec2(265, 25),
        size: 12,
        anchor: 'center',
        color: k.rgb(255, 74, 74),
      });
    }
  });

  return controls;
}

// Handle time control input
export function setupTimeControls(k, state) {
  k.onKeyPress('1', () => { state.time.speed = 1; state.time.paused = false; });
  k.onKeyPress('2', () => { state.time.speed = 10; state.time.paused = false; });
  k.onKeyPress('3', () => { state.time.speed = 100; state.time.paused = false; });
  k.onKeyPress('4', () => { state.time.speed = 1000; state.time.paused = false; });
  k.onKeyPress('5', () => { state.time.speed = 10000; state.time.paused = false; });
  k.onKeyPress('space', () => { state.time.paused = !state.time.paused; });
}
