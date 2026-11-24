/** Input manager: tracks keyboard and mouse state. */

import type { InputState, Vec2 } from './types.js';

export class InputManager {
  private state: InputState;

  constructor() {
    this.state = {
      keys: new Set(),
      mouseX: 0,
      mouseY: 0,
      mouseDown: false,
      mouseButton: 0,
    };
    this.bindEvents();
  }

  private bindEvents(): void {
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      this.state.keys.add(e.key.toLowerCase());
      // Prevent scrolling with game keys
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e: KeyboardEvent) => {
      this.state.keys.delete(e.key.toLowerCase());
    });

    window.addEventListener('mousemove', (e: MouseEvent) => {
      this.state.mouseX = e.clientX;
      this.state.mouseY = e.clientY;
    });

    window.addEventListener('mousedown', (e: MouseEvent) => {
      this.state.mouseDown = true;
      this.state.mouseButton = e.button;
    });

    window.addEventListener('mouseup', () => {
      this.state.mouseDown = false;
    });

    window.addEventListener('contextmenu', (e: Event) => {
      e.preventDefault();
    });
  }

  /** Get the current input state snapshot. */
  getState(): InputState {
    return this.state;
  }

  /** Check if a specific key is currently pressed. */
  isKeyDown(key: string): boolean {
    return this.state.keys.has(key.toLowerCase());
  }

  /** Get mouse position relative to a canvas element. */
  getMousePosition(canvas: HTMLCanvasElement): Vec2 {
    const rect = canvas.getBoundingClientRect();
    return {
      x: this.state.mouseX - rect.left,
      y: this.state.mouseY - rect.top,
    };
  }

  /** Check if mouse is currently pressed. */
  isMousePressed(): boolean {
    return this.state.mouseDown;
  }

  /** Check which mouse button is pressed (0=left, 1=middle, 2=right). */
  getMouseButton(): number {
    return this.state.mouseButton;
  }

  /** Reset input state (useful for state transitions). */
  reset(): void {
    this.state.keys.clear();
    this.state.mouseDown = false;
  }
}
