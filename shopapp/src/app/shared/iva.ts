/**
 * IVA que ya viene dentro de una línea, en céntimos para no arrastrar decimales.
 * Se calcula y redondea por línea, igual que en el servidor, para que el desglose cuadre.
 */
export function ivaIncluidoEnCentimos(subtotalCentimos: number, iva: number): number {
  const tasa = Math.round(iva * 100);
  return Math.round((subtotalCentimos * tasa) / (100 + tasa));
}
