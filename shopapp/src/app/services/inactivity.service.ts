import { EventEmitter, Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class InactivityService {

  constructor() { }
  private inactivityTimeout: any;
  public inactivityTimerReset: EventEmitter<void> = new EventEmitter<void>();

  startInactivityTimer(timeout: number): void {
    this.inactivityTimeout = setTimeout(() => {
      // Emitir evento cuando se alcanza el tiempo de inactividad
      this.inactivityTimerReset.emit();
    }, timeout);
  }

  resetInactivityTimer(timeout: number): void {
    // Reiniciar el temporizador al detectar interacción del usuario.
    clearTimeout(this.inactivityTimeout);
    this.startInactivityTimer(timeout);
  }
}
