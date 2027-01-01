import { Directive, ElementRef, HostListener, Input, OnChanges } from '@angular/core';

const RESPALDO = 'assets/img/perfume.png';

/** Foto de un perfume: carga diferida y, si falta o falla, imagen genérica. */
@Directive({
  selector: 'img[appFoto]',
  standalone: false,
})
export class FotoDirective implements OnChanges {
  @Input('appFoto') ruta: string;

  constructor(private img: ElementRef<HTMLImageElement>) {
    // Antes de asignar la ruta, o el navegador empieza a descargar sin esperar
    img.nativeElement.setAttribute('loading', 'lazy');
    img.nativeElement.setAttribute('decoding', 'async');
  }

  ngOnChanges() {
    this.img.nativeElement.src = this.ruta || RESPALDO;
  }

  @HostListener('error')
  usarRespaldo() {
    // Si también falla la genérica no se reintenta, para no entrar en un bucle
    if (this.img.nativeElement.getAttribute('src') !== RESPALDO) {
      this.img.nativeElement.src = RESPALDO;
    }
  }
}
