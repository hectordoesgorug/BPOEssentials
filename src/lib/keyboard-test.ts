export const keyRows = [
  ["Escape", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12"],
  ["Backquote", "Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8", "Digit9", "Digit0", "Minus", "Equal", "Backspace"],
  ["Tab", "KeyQ", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY", "KeyU", "KeyI", "KeyO", "KeyP", "BracketLeft", "BracketRight", "Backslash"],
  ["CapsLock", "KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH", "KeyJ", "KeyK", "KeyL", "Semicolon", "Quote", "Enter"],
  ["ShiftLeft", "KeyZ", "KeyX", "KeyC", "KeyV", "KeyB", "KeyN", "KeyM", "Comma", "Period", "Slash", "ShiftRight"],
  ["ControlLeft", "MetaLeft", "AltLeft", "Space", "AltRight", "MetaRight", "ContextMenu", "ControlRight"],
];
export const extraRows = [
  ["PrintScreen", "ScrollLock", "Pause"], ["Insert", "Home", "PageUp"], ["Delete", "End", "PageDown"],
  ["ArrowUp"], ["ArrowLeft", "ArrowDown", "ArrowRight"],
  ["NumLock", "NumpadDivide", "NumpadMultiply", "NumpadSubtract"],
  ["Numpad7", "Numpad8", "Numpad9", "NumpadAdd"], ["Numpad4", "Numpad5", "Numpad6"],
  ["Numpad1", "Numpad2", "Numpad3", "NumpadEnter"], ["Numpad0", "NumpadDecimal"],
];
const labels: Record<string, string> = { Backquote: "`", Minus: "−", Equal: "=", BracketLeft: "[", BracketRight: "]", Backslash: "\\",
  Semicolon: ";", Quote: "'", Comma: ",", Period: ".", Slash: "/", Space: "Space", ControlLeft: "Ctrl L", ControlRight: "Ctrl R",
  ShiftLeft: "Shift L", ShiftRight: "Shift R", AltLeft: "Alt L", AltRight: "Alt R", MetaLeft: "Meta L", MetaRight: "Meta R",
  ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→" };
export function keyLabel(code: string) {
  return labels[code] ?? code.replace(/^Key|^Digit|^Numpad/, "");
}
export type KeyboardState = { pressed: string[]; tested: string[]; key: string; code: string; modifiers: string[] };
export function emptyKeyboard(): KeyboardState { return { pressed: [], tested: [], key: "", code: "", modifiers: [] }; }
export function updateKeyboard(state: KeyboardState, event: { code: string; key: string; ctrlKey: boolean; altKey: boolean; shiftKey: boolean; metaKey: boolean }, down: boolean): KeyboardState {
  const code = event.code || event.key;
  const pressed = new Set(state.pressed), tested = new Set(state.tested);
  if (down) { pressed.add(code); tested.add(code); } else pressed.delete(code);
  const modifiers = [event.ctrlKey && "Ctrl", event.altKey && "Alt", event.shiftKey && "Shift", event.metaKey && "Meta"].filter((v): v is string => !!v);
  return { pressed: [...pressed], tested: [...tested], key: down ? event.key : state.key, code: down ? code : state.code, modifiers };
}
