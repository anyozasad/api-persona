import { qrcodegen } from './qrcodegen';

export type QrFiscal = { size: number; path: string };

/** QR local y escaneable. Codifica exactamente el texto fiscal recibido del emisor. */
export function crearQrFiscal(texto: string): QrFiscal | null {
  const datos = String(texto || '').trim();
  // Nunca mostrar un QR fiscal armado con una referencia interna VTA/PG.
  if (!/^\d{11}\|03\|B[A-Z0-9]{3}\|\d+\|/.test(datos)) return null;
  try {
    const qr = qrcodegen.QrCode.encodeText(datos, qrcodegen.QrCode.Ecc.MEDIUM);
    const margen = 4;
    const partes: string[] = [];
    for (let y = 0; y < qr.size; y++) {
      for (let x = 0; x < qr.size; x++) {
        if (qr.getModule(x, y)) partes.push('M' + (x + margen) + ',' + (y + margen) + 'h1v1h-1z');
      }
    }
    return { size: qr.size + margen * 2, path: partes.join('') };
  } catch {
    return null;
  }
}
