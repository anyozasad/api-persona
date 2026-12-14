/**
 * Generación LOCAL del QR de un comprobante electrónico ya emitido.
 *
 * No crea un CPE, no inventa una serie ni verifica su validez tributaria.
 * Usa textualmente el QR recibido de un emisor SUNAT/SEE-SOL/PSE/OSE.
 *
 * qrcode-generator © Kazuhiko Arase, MIT, autohospedado en /assets/vendor.
 */
type QrModel = {
  addData(payload: string, mode?: string): void;
  make(): void;
  createDataURL(cellSize?: number, margin?: number): string;
};
type QrFactory = (typeNumber: number, errorCorrectionLevel: 'L'|'M'|'Q'|'H') => QrModel;
const qrCache = new Map<string, string>();

export function qrCpeOriginalDesdeEmisor(payload: unknown): string | null {
  if (typeof payload !== 'string') return null;
  const contenido = payload.trim();
  // Solo datos del comprobante recibido. Nunca crear datos con IDs de pagos.
  if (!contenido || contenido.length > 2500) return null;
  const fn = (window as Window & { qrcode?: QrFactory }).qrcode;
  if (typeof fn !== 'function') return null;
  const previo = qrCache.get(contenido);
  if (previo) return previo;

  try {
    const qr = fn(0, 'M');
    qr.addData(contenido, 'Byte');
    qr.make();
    const pngGif = qr.createDataURL(5, 4);
    if (!/^data:image\/gif;base64,[a-zA-Z0-9+/=]+$/.test(pngGif)) return null;
    if (qrCache.size > 35) qrCache.clear();
    qrCache.set(contenido, pngGif);
    return pngGif;
  } catch {
    // Un QR dañado no se reemplaza con un QR ficticio.
    return null;
  }
}
