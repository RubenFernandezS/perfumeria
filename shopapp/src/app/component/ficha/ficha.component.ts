import { Location } from '@angular/common';
import { Component, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, switchMap } from 'rxjs';
import { Perfume } from 'src/app/model/perfume';
import { mensajeError } from 'src/app/services/api.interceptor';
import { CarritoComprasService } from 'src/app/services/carrito-compras.service';
import { PerfumeService } from 'src/app/services/perfume.service';
import { EXISTENCIAS_BAJAS, GENEROS, contenido, porTono } from 'src/app/shared/perfumes';

const PARECIDOS = 6;

@Component({
  selector: 'app-ficha',
  templateUrl: './ficha.component.html',
  styleUrls: ['./ficha.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class FichaComponent implements OnInit, OnDestroy {
  public perfume: Perfume = null;
  public parecidos: Perfume[] = [];
  public cantidad = 1;
  public cargando = true;
  public error = '';
  private id: number;
  private catalogo: Subscription;
  // Si se llegó directo a esta dirección, atrás está otro sitio
  private readonly hayAnterior = !!this.router.getCurrentNavigation()?.previousNavigation;

  constructor(
    public carrito: CarritoComprasService,
    private perfumeService: PerfumeService,
    private route: ActivatedRoute,
    private router: Router,
    private location: Location,
    private titulo: Title,
  ) {}

  ngOnInit() {
    this.catalogo = this.route.paramMap
      .pipe(
        switchMap((parametros) => {
          this.id = Number(parametros.get('id'));
          this.perfume = null;
          this.parecidos = [];
          this.cargando = true;
          this.cantidad = this.carrito.cantidades[this.id] || 1;
          return this.perfumeService.getCatalogo();
        }),
      )
      .subscribe({
        next: (perfumes) => this.recibir(perfumes),
        error: (error) => {
          this.cargando = false;
          this.error = mensajeError(error);
        },
      });
  }

  ngOnDestroy() {
    this.catalogo.unsubscribe();
    document.body.style.background = '';
    this.titulo.setTitle('Perfumería');
  }

  private recibir(perfumes: Perfume[]) {
    this.cargando = false;
    this.perfume = perfumes.find((p) => p.id === this.id) ?? null;
    // El color llega hasta la cabecera, que es de toda la página
    document.body.style.background = this.perfume ? this.perfume.color || '#f0d1cf' : '';
    if (!this.perfume) return;
    this.titulo.setTitle(`${this.perfume.nombre} de ${this.perfume.marca} | Perfumería`);
    this.cantidad = Math.max(1, Math.min(this.cantidad, this.perfume.stock));
    const { familia } = this.perfume;
    this.parecidos = !familia
      ? []
      : porTono(perfumes.filter((p) => p.familia === familia && p.id !== this.id && p.stock > 0)).slice(0, PARECIDOS);
  }

  get resumen(): string {
    const para = `para ${GENEROS[this.perfume.genero] ?? 'todos'}, ${contenido(this.perfume)}.`;
    return this.perfume.familia ? `${this.perfume.familia}, ${para}` : para[0].toUpperCase() + para.slice(1);
  }

  get existencias(): string {
    const { stock } = this.perfume;
    if (stock < 1) return 'Agotado.';
    return stock > EXISTENCIAS_BAJAS ? '' : stock === 1 ? 'Queda 1.' : `Quedan ${stock}.`;
  }

  get textoComprar(): string {
    const puestos = this.carrito.cantidades[this.id];
    if (!puestos) return 'Agregar al carrito';
    return puestos === this.cantidad ? 'Agregado al carrito' : 'Actualizar el carrito';
  }

  comprar() {
    this.carrito.poner(this.perfume, this.cantidad);
  }

  volver() {
    if (this.hayAnterior) this.location.back();
    else this.router.navigate(['/']);
  }
}
