/**
 * Codificação compacta usada no salvamento: bits de exploração, tipos de terreno (nibbles) e soma de verificação cyrb53.
 */
// empacota valores 0..15 (dois por byte) — usado para gravar o layout dos andares
export function packNibbles(arr) { let s = ''; for (let i = 0; i < arr.length; i += 2) s += String.fromCharCode((arr[i] & 15) | ((arr[i + 1] & 15) << 4)); return btoa(s); }

export function unpackNibbles(b64, n) { const s = atob(b64); if (s.length !== Math.ceil(n / 2)) throw new Error('tamanho inválido'); const out = new Uint8Array(n); for (let i = 0; i < n; i++) out[i] = (s.charCodeAt(i >> 1) >> ((i & 1) * 4)) & 15; return out; }

// ---------------------------------------------------------------- utilidades
export function cyrb53(str, seed) {
  let h1 = 0xdeadbeef ^ (seed || 0), h2 = 0x41c6ce57 ^ (seed || 0);
  for (let i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507); h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507); h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

export function packBits(arr) {
  const bytes = new Uint8Array(Math.ceil(arr.length / 8));
  for (let i = 0; i < arr.length; i++) if (arr[i]) bytes[i >> 3] |= 1 << (i & 7);
  let s = ''; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

export function unpackBits(b64, n) {
  try {
    const s = atob(b64); if (s.length !== Math.ceil(n / 8)) return null;
    const out = new Uint8Array(n); for (let i = 0; i < n; i++) out[i] = (s.charCodeAt(i >> 3) >> (i & 7)) & 1;
    return out;
  } catch (e) { return null; }
}
