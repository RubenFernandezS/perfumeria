import { Location } from '@angular/common';
import { Component, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { Perfume } from 'src/app/model/perfume';
import { mensajeError } from 'src/app/services/api.interceptor';
import { PerfumeService } from 'src/app/services/perfume.service';
import { FAMILIAS, porTono } from 'src/app/shared/perfumes';
import { sinTildes } from 'src/app/shared/sin-tildes';

const DESTACADOS = 7;

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class HomeComponent implements OnInit, OnDestroy {
  public perfumes: Perfume[] = [];
  public filtrados: Perfume[] = [];
  public destacados: Perfume[] = [];
  public marcas: string[] = [];
  public familias: typeof FAMILIAS = [];

  public texto = '';
  public marca = '';
  public familia = '';
  public todos = false;

  public loading = false;
  public error = '';
  private catalogo: Subscription;

  constructor(private perfumeService: PerfumeService, private route: ActivatedRoute, private location: Location) {}

  ngOnInit() {
    const filtros = this.route.snapshot.queryParamMap;
    this.texto = filtros.get('buscar') ?? '';
    this.marca = filtros.get('marca') ?? '';
    this.familia = filtros.get('familia') ?? '';
    this.todos = filtros.has('todos');
    this.cargar();
  }

  ngOnDestroy() {
    this.catalogo?.unsubscribe();
  }

  cargar() {
    this.loading = true;
    this.error = '';
    this.catalogo = this.perfumeService.getCatalogo().subscribe({
      next: (perfumes) => {
        this.loading = false;
        this.recibir(perfumes.filter((p) => p.estado === 'Activo' && p.stock > 0));
        if (perfumes.length === 0) this.error = 'No hay perfumes disponibles.';
      },
      error: (error) => {
        this.loading = false;
        this.error = mensajeError(error);
      },
    });
  }

  private recibir(perfumes: Perfume[]) {
    this.perfumes = porTono(perfumes);
    this.marcas = [...new Set(perfumes.map((p) => p.marca))].sort((a, b) => a.localeCompare(b, 'es'));
    this.familias = FAMILIAS.filter((f) => perfumes.some((p) => p.familia === f.nombre));
    // Un filtro guardado puede apuntar a algo que ya no está
    if (!this.marcas.includes(this.marca)) this.marca = '';
    if (!this.familias.some((f) => f.nombre === this.familia)) this.familia = '';

    // Repartidos entre los que tienen color y notas, para que la franja recorra todos los tonos
    const completos = this.perfumes.filter((p) => p.color && p.notasSalida && p.rutaImagen);
    this.destacados =
      completos.length < DESTACADOS
        ? []
        : Array.from({ length: DESTACADOS }, (_, i) => completos[Math.round((i * (completos.length - 1)) / (DESTACADOS - 1))]);
    this.aplicarFiltros();
  }

  get sinFiltros(): boolean {
    return !this.texto.trim() && !this.marca && !this.familia;
  }

  /** En el celular se empieza con una muestra. */
  get recortado(): boolean {
    return !this.todos && this.sinFiltros && this.perfumes.length > 8;
  }

  get columnas(): number {
    const cuantos = this.filtrados.length;
    return cuantos === 7 ? 7 : Math.max(1, Math.min(cuantos, 6));
  }

  filtrar() {
    this.aplicarFiltros();
    this.recordar();
  }

  elegirFamilia(familia: string) {
    this.familia = familia;
    this.filtrar();
  }

  limpiar() {
    this.texto = this.marca = this.familia = '';
    this.filtrar();
  }

  verTodos() {
    this.todos = true;
    this.recordar();
  }

  private aplicarFiltros() {
    // trim: los teclados de celular agregan un espacio al completar la palabra
    const buscado = sinTildes(this.texto.trim());
    this.filtrados = this.perfumes.filter(
      (p) =>
        (!this.familia || p.familia === this.familia) &&
        (!this.marca || p.marca === this.marca) &&
        (!buscado || sinTildes(p.nombre).includes(buscado) || sinTildes(p.marca).includes(buscado)),
    );
  }

  /** Los filtros van en la dirección: al volver de un perfume, la lista sigue igual. */
  private recordar() {
    const filtros = new URLSearchParams();
    if (this.texto.trim()) filtros.set('buscar', this.texto.trim());
    if (this.marca) filtros.set('marca', this.marca);
    if (this.familia) filtros.set('familia', this.familia);
    if (this.todos) filtros.set('todos', '1');
    // Con el mismo estado, o el navegador olvida hasta dónde se había bajado
    this.location.replaceState(this.location.path().split('?')[0], filtros.toString(), this.location.getState());
  }
}
