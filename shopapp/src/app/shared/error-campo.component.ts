import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { AbstractControl } from '@angular/forms';

/** Dice qué le falta a un campo, cuando la persona ya pasó por él. */
@Component({
  selector: 'app-error-campo',
  template: `@if (control?.invalid && control.touched) {<span class="error" role="alert">{{ mensaje }}</span>}`,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ErrorCampoComponent {
  @Input() control: AbstractControl;

  get mensaje(): string {
    const e = this.control.errors;
    if (e['required']) return 'Este dato es obligatorio.';
    if (e['maxlength']) return `Escriba ${e['maxlength'].requiredLength} caracteres como máximo.`;
    if (e['minlength']) return `Escriba al menos ${e['minlength'].requiredLength} caracteres.`;
    if (e['email']) return 'Escriba un correo como correo@ejemplo.com.';
    if (e['min']) return `Escriba ${e['min'].min} o más.`;
    if (e['max']) return `Escriba ${e['max'].max} o menos.`;
    if (e['oscuro']) return 'Elija un color más claro: el texto no se leería.';
    return 'Revise este dato.';
  }
}
