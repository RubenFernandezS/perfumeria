const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];

/** La API manda "2026-12-31T00:00:00": se toma la fecha escrita, sin que la zona horaria la mueva. */
export function soloFecha(fecha: Date | string): string {
  return String(fecha).slice(0, 10);
}

export function fechaCorta(fecha: Date | string): string {
  const [anio, mes, dia] = soloFecha(fecha).split('-').map(Number);
  return `${dia} ${MESES[mes - 1]} ${anio}`;
}
