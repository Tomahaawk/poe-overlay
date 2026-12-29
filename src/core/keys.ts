const MODIFIER = /^(control|ctrl|alt|shift)$/i;
const FUNCTION_KEY = /^f([1-9]|1\d|2[0-4])$/i;
const KEY = /^([a-z\d]|insert|delete|home|end|pageup|pagedown|space|tab)$/i;

/**
 * O Electron ignora modificadores desconhecidos: "Banana+X" viraria só "X" e
 * roubaria a tecla do jogo. Teclas comuns exigem Ctrl ou Alt.
 */
export function isSafeShortcut(shortcut: string): boolean {
  const parts = shortcut.split('+');
  const key = parts.pop() ?? '';
  if (!parts.every((part) => MODIFIER.test(part))) return false;
  return FUNCTION_KEY.test(key) || (KEY.test(key) && parts.some((part) => !/^shift$/i.test(part)));
}
