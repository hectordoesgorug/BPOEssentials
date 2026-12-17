export const systems = ["Windows", "macOS", "Linux"] as const;
export type System = typeof systems[number];
export const shortcutCategories = ["General", "Text editing", "Window management", "Files and folders", "System controls", "Web browsing", "Screenshots", "Accessibility"] as const;
type Shortcut = { system: System; app: string; category: typeof shortcutCategories[number]; action: string; keys: string; note?: string };
const rows: Record<System, [Shortcut["category"], string, string, string, string?][]> = {
  Windows: [
    ["General", "Windows", "Open Run", "Win + R"], ["General", "Common apps", "Undo", "Ctrl + Z"],
    ["Text editing", "Common apps", "Copy selection", "Ctrl + C"], ["Text editing", "Common apps", "Paste", "Ctrl + V"],
    ["Window management", "Windows", "Switch open apps", "Alt + Tab"], ["Window management", "Windows", "Maximize window", "Win + Up"],
    ["Files and folders", "File Explorer", "Open File Explorer", "Win + E"], ["Files and folders", "File Explorer", "Rename selected item", "F2"],
    ["System controls", "Windows", "Open Settings", "Win + I"], ["System controls", "Windows", "Open Task Manager", "Ctrl + Shift + Esc"],
    ["Web browsing", "Chrome", "Open a new tab", "Ctrl + T"], ["Web browsing", "Chrome", "Reopen closed tab", "Ctrl + Shift + T"],
    ["Screenshots", "Windows", "Open screen snipping", "Win + Shift + S"], ["Screenshots", "Windows", "Save full screenshot", "Win + PrtSc"],
    ["Accessibility", "Windows", "Open Magnifier", "Win + Plus"], ["Accessibility", "Windows", "Toggle Narrator", "Win + Ctrl + Enter"],
  ],
  macOS: [
    ["General", "macOS", "Open Spotlight", "Command + Space"], ["General", "Common apps", "Undo", "Command + Z"],
    ["Text editing", "Common apps", "Copy selection", "Command + C"], ["Text editing", "Common apps", "Paste", "Command + V"],
    ["Window management", "macOS", "Switch apps", "Command + Tab"], ["Window management", "macOS", "Minimize window", "Command + M"],
    ["Files and folders", "Finder", "Open a new Finder window", "Command + N"], ["Files and folders", "Finder", "Move selected item to Trash", "Command + Delete"],
    ["System controls", "macOS", "Force Quit dialog", "Option + Command + Esc"], ["System controls", "macOS", "Lock screen", "Control + Command + Q"],
    ["Web browsing", "Chrome", "Open a new tab", "Command + T"], ["Web browsing", "Chrome", "Reopen closed tab", "Command + Shift + T"],
    ["Screenshots", "macOS", "Capture entire screen", "Shift + Command + 3"], ["Screenshots", "macOS", "Capture selected area", "Shift + Command + 4"],
    ["Accessibility", "macOS", "Toggle VoiceOver", "Command + F5", "Function key settings may apply."],
  ],
  Linux: [
    ["General", "GNOME", "Open Activities overview", "Super"], ["General", "Common apps", "Undo", "Ctrl + Z", "Application dependent."],
    ["Text editing", "Common apps", "Copy selection", "Ctrl + C", "Terminal shortcuts differ."], ["Text editing", "Common apps", "Paste", "Ctrl + V", "Terminal shortcuts differ."],
    ["Window management", "GNOME", "Switch windows", "Super + Tab"], ["Window management", "GNOME", "Maximize window", "Super + Up"],
    ["Files and folders", "GNOME Files", "Open a new window", "Ctrl + N"], ["Files and folders", "GNOME Files", "Rename selected item", "F2"],
    ["System controls", "GNOME", "Lock screen", "Super + L"], ["System controls", "GNOME", "Open command prompt", "Alt + F2"],
    ["Web browsing", "Chrome", "Open a new tab", "Ctrl + T"], ["Web browsing", "Chrome", "Reopen closed tab", "Ctrl + Shift + T"],
    ["Screenshots", "GNOME", "Open screenshot interface", "Print Screen"],
    ["Accessibility", "GNOME", "Toggle Orca screen reader", "Super + Alt + S", "Requires Orca."],
  ],
};
export const shortcuts: Shortcut[] = systems.flatMap(system => rows[system].map(([category, app, action, keys, note]) => ({ system, category, app, action, keys, note })));
export const shortcutSources = [
  ["Windows shortcuts", "https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows"],
  ["Mac shortcuts", "https://support.apple.com/en-us/102650"],
  ["GNOME shortcuts", "https://help.gnome.org/users/gnome-help/stable/shell-keyboard-shortcuts.html"],
  ["Orca shortcuts", "https://help.gnome.org/orca/commands_controlling_orca.html"],
  ["Chrome shortcuts", "https://support.google.com/chrome/answer/157179"],
] as const;
