import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';

const ACTIVIDAD = ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'touchmove', 'wheel', 'scroll'];
// capture: el desplazamiento de un contenedor interno no sube hasta document
const OPCIONES = { capture: true, passive: true };

@Injectable({
  providedIn: 'root'
})
export class InactivityService implements OnDestroy {
  private readonly aviso = new Subject<void>();
  /** Emite una vez cuando se cumple el límite sin actividad. */
  public readonly inactivo = this.aviso.asObservable();

  private vigilando = false;
  private limite = 0;
  private ultimaActividad = 0;
  private temporizador: ReturnType<typeof setTimeout>;

  constructor(private zona: NgZone) {}

  iniciar(limite: number): void {
    this.detener();
    this.vigilando = true;
    this.limite = limite;
    this.ultimaActividad = Date.now();
    // Fuera de Angular: cada movimiento del mouse dispararía la detección de cambios
    this.zona.runOutsideAngular(() => {
      ACTIVIDAD.forEach((evento) => document.addEventListener(evento, this.alInteractuar, OPCIONES));
      document.addEventListener('visibilitychange', this.revisar);
      this.temporizador = setTimeout(this.revisar, limite);
    });
  }

  detener(): void {
    if (!this.vigilando) return;
    this.vigilando = false;
    clearTimeout(this.temporizador);
    ACTIVIDAD.forEach((evento) => document.removeEventListener(evento, this.alInteractuar, OPCIONES));
    document.removeEventListener('visibilitychange', this.revisar);
  }

  ngOnDestroy(): void {
    this.detener();
  }

  private alInteractuar = () => {
    // Tras una suspensión el primer toque puede llegar antes que el temporizador
    if (Date.now() - this.ultimaActividad >= this.limite) this.revisar();
    else this.ultimaActividad = Date.now();
  };

  // Se mira la hora real: un equipo suspendido detiene los temporizadores
  private revisar = () => {
    if (!this.vigilando) return;
    clearTimeout(this.temporizador);
    const restante = this.limite - (Date.now() - this.ultimaActividad);
    if (restante > 0) {
      this.temporizador = setTimeout(this.revisar, restante);
      return;
    }
    this.detener();
    this.zona.run(() => this.aviso.next());
  };
}
