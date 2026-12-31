/** Texto en minúsculas y sin tildes, para que la búsqueda no dependa de cómo se escriba. */
export function sinTildes(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}
