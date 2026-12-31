import { Injectable } from '@angular/core';
import { MAT_NATIVE_DATE_FORMATS, MatDateFormats, NativeDateAdapter } from '@angular/material/core';
import { MatDatepickerIntl } from '@angular/material/datepicker';

const FORMATO_ENTRADA = 'dd/MM/yyyy';

export const FORMATOS_FECHA: MatDateFormats = {
  parse: { dateInput: 'd/M/yyyy' },
  display: { ...MAT_NATIVE_DATE_FORMATS.display, dateInput: FORMATO_ENTRADA },
};

export const CALENDARIO_EN_ESPANOL = Object.assign(new MatDatepickerIntl(), {
  calendarLabel: 'Calendario',
  openCalendarLabel: 'Abrir calendario',
  closeCalendarLabel: 'Cerrar calendario',
  prevMonthLabel: 'Mes anterior',
  nextMonthLabel: 'Mes siguiente',
  prevYearLabel: 'Año anterior',
  nextYearLabel: 'Año siguiente',
  prevMultiYearLabel: '24 años anteriores',
  nextMultiYearLabel: '24 años siguientes',
  switchToMonthViewLabel: 'Elegir día',
  switchToMultiYearViewLabel: 'Elegir mes y año',
});

/** Fecha para la API, con las partes locales: toISOString la correría por la zona horaria. */
export function fechaParaApi(fecha: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

/**
 * NativeDateAdapter lee el texto con Date.parse, que toma el mes antes que el día sin importar
 * la configuración regional: aquí se lee día/mes/año.
 */
@Injectable()
export class FechaAdapter extends NativeDateAdapter {
  override parse(valor: any): Date | null {
    const texto = String(valor ?? '').trim();
    if (!texto) return null;
    const partes = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto);
    return partes ? this.fechaReal(+partes[3], +partes[2], +partes[1]) : this.invalid();
  }

  // La API manda "2026-05-12T00:00:00" o solo la fecha: la zona horaria no debe correr el día
  override deserialize(valor: any): Date | null {
    const iso = typeof valor === 'string' ? /^(\d{4})-(\d{2})-(\d{2})(T|$)/.exec(valor) : null;
    return iso ? this.fechaReal(+iso[1], +iso[2], +iso[3]) : super.deserialize(valor);
  }

  override format(fecha: Date, formato: Object): string {
    if (formato !== FORMATO_ENTRADA) return super.format(fecha, formato);
    const [anio, mes, dia] = fechaParaApi(fecha).split('-');
    return `${dia}/${mes}/${anio}`;
  }

  private fechaReal(anio: number, mes: number, dia: number): Date {
    const fecha = new Date(anio, mes - 1, dia);
    // Date acepta 31/02 y lo pasa a marzo. Un año menor a 1900 es un error de tecleo
    const existe = anio >= 1900 && fecha.getMonth() === mes - 1 && fecha.getDate() === dia;
    return existe ? fecha : this.invalid();
  }
}
