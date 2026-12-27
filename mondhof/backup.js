// Spielstand als Text: zum Kopieren, Aufheben und auf einem anderen Symbol oder Handy wieder einfügen
const HEAD = 'MONDHOF1:';
export function encode(S) {
  const bytes = new TextEncoder().encode(JSON.stringify(S));
  return HEAD + btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
}
// Gibt den Spielstand zurück oder null, wenn der Text kein vollständiger Code ist
export function decode(text) {
  const t = String(text).replace(/\s+/g, ''), at = t.indexOf(HEAD);
  if (at < 0) return null;
  try {
    const bin = atob(t.slice(at + HEAD.length)), S = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
    return S && S.v === 1 && S.stats && S.crops && Array.isArray(S.plots) ? S : null;
  } catch { return null; }
}
