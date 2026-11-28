// input.js — keyboard and mouse state for the game.
//
// Two kinds of queries:
//   held(code)      — is the key down right now (movement, ducking)
//   pressed(code)   — did the key go down this frame (jump, pause, menus)
// Mouse clicks are queued with their canvas coordinates so screens can
// hit-test their own buttons; the game loop drains the queue each frame
// and calls endFrame() to clear the edge-triggered state.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keysDown = new Set();
    this.keysPressed = new Set();
    this.clicks = [];
    this.mouseX = 0;
    this.mouseY = 0;

    window.addEventListener('keydown', (event) => {
      if (this.isGameKey(event.code)) event.preventDefault();
      if (!event.repeat) this.keysPressed.add(event.code);
      this.keysDown.add(event.code);
    });
    window.addEventListener('keyup', (event) => {
      this.keysDown.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keysDown.clear();
    });

    canvas.addEventListener('mousemove', (event) => {
      const point = this.toCanvasPoint(event);
      this.mouseX = point.x;
      this.mouseY = point.y;
    });
    canvas.addEventListener('mousedown', (event) => {
      const point = this.toCanvasPoint(event);
      this.clicks.push(point);
    });
  }

  isGameKey(code) {
    return (
      code.startsWith('Arrow') ||
      code === 'Space' ||
      code === 'KeyA' ||
      code === 'KeyD' ||
      code === 'KeyW' ||
      code === 'KeyS'
    );
  }

  // Convert a mouse event into canvas pixel coordinates (the canvas is
  // CSS-scaled, so client coordinates need rescaling).
  toCanvasPoint(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * this.canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * this.canvas.height,
    };
  }

  held(...codes) {
    return codes.some((code) => this.keysDown.has(code));
  }

  pressed(...codes) {
    return codes.some((code) => this.keysPressed.has(code));
  }

  takeClicks() {
    const out = this.clicks;
    this.clicks = [];
    return out;
  }

  endFrame() {
    this.keysPressed.clear();
  }
}
