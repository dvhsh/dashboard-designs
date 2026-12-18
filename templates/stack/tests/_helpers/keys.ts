/**
 * @file keys.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Typing and key presses for component tests, as a person's keyboard sends them.
 * @whererun [SERVER]
 */

import { act } from "./render";

/**
 * Sets an input's value the way typing does, so React sees an input event.
 * @param input The text box.
 * @param value The whole new value.
 */
export const type = (input: HTMLInputElement, value: string): void =>
  act(() => {
    input.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

/**
 * Presses one key on an element: keydown then keyup.
 * @param el The focused element.
 * @param key The `KeyboardEvent.key`.
 */
export const press = (el: Element, key: string): void =>
  act(() => {
    el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    el.dispatchEvent(new KeyboardEvent("keyup", { key, bubbles: true, cancelable: true }));
  });

/**
 * Lets pending promises and timers run inside act.
 * @param ms How long to wait.
 */
export const wait = (ms = 0): Promise<void> =>
  act(() => new Promise<void>((r) => setTimeout(r, ms))) as Promise<void>;
