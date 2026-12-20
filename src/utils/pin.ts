export const PIN_MIN_DIGITS = 4;

export const PIN_MAX_DIGITS = 64;

export function isValidPin(pin: string): boolean {
  if (pin.length < PIN_MIN_DIGITS || pin.length > PIN_MAX_DIGITS) return false;
  for (let i = 0; i < pin.length; i += 1) {
    const code = pin.charCodeAt(i);
    if (code < 48 || code > 57) return false;
  }
  return true;
}
