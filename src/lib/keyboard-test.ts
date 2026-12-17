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

export type KeyPosition = { code: string; row: number; column: number; width: number; height: number };
function positionRows(rows: string[][], widths: number[][]): KeyPosition[] {
  return rows.flatMap((keys, r) => {
    let column = 1;
    return keys.map((code, i) => {
      const width = widths[r][i] ?? 4;
      const position = { code, row: r + 1, column, width, height: 1 };
      column += width;
      return position;
    });
  });
}
export const mainPositions: KeyPosition[] = [
  ...["Escape", ...Array.from({length:12},(_,i)=>"F"+(i+1))].map((code,i)=>({
    code, row:1, column:[1,7,11,15,19,24,28,32,36,41,45,49,53][i], width:i===0?5:4, height:1
  })),
  ...positionRows(keyRows.slice(1), keyRows.slice(1).map(row => row.map(code => ({
    Backspace:8, Tab:6, Backslash:6, CapsLock:7, Enter:9, ShiftLeft:9, ShiftRight:11,
    ControlLeft:6, MetaLeft:5, AltLeft:5, Space:25, AltRight:5, MetaRight:5, ContextMenu:4, ControlRight:5
  } as Record<string,number>)[code] ?? 4))).map(p=>({...p,row:p.row+1}))
];
export const navigationPositions: KeyPosition[] = [
  ...["PrintScreen","ScrollLock","Pause"].map((code,i)=>({code,row:1,column:i*4+1,width:4,height:1})),
  ...["Insert","Home","PageUp"].map((code,i)=>({code,row:2,column:i*4+1,width:4,height:1})),
  ...["Delete","End","PageDown"].map((code,i)=>({code,row:3,column:i*4+1,width:4,height:1})),
  {code:"ArrowUp",row:5,column:5,width:4,height:1},
  ...["ArrowLeft","ArrowDown","ArrowRight"].map((code,i)=>({code,row:6,column:i*4+1,width:4,height:1})),
];
export const keypadPositions: KeyPosition[] = [
  ...["NumLock","NumpadDivide","NumpadMultiply","NumpadSubtract"].map((code,i)=>({code,row:2,column:i*4+1,width:4,height:1})),
  ...["Numpad7","Numpad8","Numpad9"].map((code,i)=>({code,row:3,column:i*4+1,width:4,height:1})),
  {code:"NumpadAdd",row:3,column:13,width:4,height:2},
  ...["Numpad4","Numpad5","Numpad6"].map((code,i)=>({code,row:4,column:i*4+1,width:4,height:1})),
  ...["Numpad1","Numpad2","Numpad3"].map((code,i)=>({code,row:5,column:i*4+1,width:4,height:1})),
  {code:"NumpadEnter",row:5,column:13,width:4,height:2},
  {code:"Numpad0",row:6,column:1,width:8,height:1},{code:"NumpadDecimal",row:6,column:9,width:4,height:1},
];
