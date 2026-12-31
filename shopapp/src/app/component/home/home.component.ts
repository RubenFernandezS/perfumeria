import { Component, OnInit } from '@angular/core';

import { PerfumeService } from 'src/app/services/perfume.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Concepto } from 'src/app/model/concepto';
import { Router } from '@angular/router';
import { CarritoComprasService } from 'src/app/services/carrito-compras.service';
import { Perfume } from 'src/app/model/perfume';
import { mensajeError } from 'src/app/services/api.interceptor';
import { ClienteService } from 'src/app/services/cliente.service';
import { DemoService } from 'src/app/services/demo.service';
import { sinTildes } from 'src/app/shared/sin-tildes';
import { combineLatest, from, map, switchMap } from 'rxjs';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
})
export class HomeComponent implements OnInit {
  public lstPerfumes: Perfume[] = [];
  public lstMarcas: string[] = [];
  public lstFiltrada: Perfume[] = [];

  public lstPerfumesFactura: Perfume[] = [];
  public lstConceptos: Concepto[] = [];
  public sizeCar: number = 0;

  public page?: number = 1;
  public filterPerfumes: string = '';
  public marcaSeleccionada: string = '';
  public loading: boolean = false;
  public error: string = '';

  // Mapa de cantidades usando el ID del perfume como clave (CORRECCIÓN DEL BUG)
  public cantidades: { [id: number]: number } = {};

  public perfume: Perfume = null;

  constructor(
    private perfumeService: PerfumeService,
    private snackBar: MatSnackBar,
    private router: Router,
    private carrito: CarritoComprasService,
    private clienteService: ClienteService,
    private demoService: DemoService,
  ) {}

  // Se espera a saber si hay sesión, para que la franja no aparezca y se quite enseguida
  public readonly ofrecerDemo = from(this.clienteService.sesionLista).pipe(
    switchMap(() => combineLatest([this.demoService.demo, this.clienteService.client])),
    map(([demo, sesion]) => !!demo && !sesion),
  );

  ngOnInit() {
    this.getPerfumes();

    const { perfumes, conceptos } = this.carrito.leerCarrito();
    this.lstPerfumesFactura = perfumes;
    this.lstConceptos = conceptos;
    this.sizeCar = perfumes.length;
  }

  getPerfumes() {
    this.loading = true;
    this.error = '';
    this.perfumeService.getPerfume().subscribe({ next: (perfumes) => {
      if (perfumes.length === 0) {
        this.showMessage('No hay perfumes disponibles');
        this.loading = false;
        return;
      }

      this.lstPerfumes = perfumes.filter(
        (p) => p.estado === 'Activo' && p.stock > 0,
      );

      // Inicializa cantidades usando el ID como clave
      this.lstPerfumes.forEach((p) => (this.cantidades[p.id] = 0));

      this.lstFiltrada = [...this.lstPerfumes];
      this.getMarcas();
      this.loading = false;
    }, error: (error) => {
      this.loading = false;
      this.error = mensajeError(error);
    } });
  }

  getPerfume(perfume: Perfume) {
    this.perfume = perfume;
  }

  // CORRECCIÓN: recibe el perfume completo en lugar del índice
  addCar(perfume: Perfume) {
    const cantidad = this.cantidades[perfume.id];
    if (cantidad > 0) {
      if (perfume.stock >= cantidad) {
        const concepto: Concepto = {
          idConcepto: 1,
          idFactura: 1,
          cantidad: cantidad,
          precioUnitario: perfume.precioVenta,
          subtotal: perfume.precioVenta * cantidad,
          idPerfume: perfume.id,
          estado: 'Activo',
        };
        if (
          !this.lstConceptos.find((c) => c.idPerfume === concepto.idPerfume)
        ) {
          this.lstConceptos.push(concepto);
          this.lstPerfumesFactura.push(perfume);
          this.sizeCar = this.lstPerfumesFactura.length;
          this.guardarCarrito();
          this.showMessage('¡Agregado al carrito!');
        } else {
          this.showMessage('Este perfume ya está en el carrito');
        }
      } else {
        this.showMessage(
          `Solo hay disponibles ${perfume.stock} unidades de ${perfume.nombre}`,
        );
      }
    } else {
      this.showMessage('Seleccione la cantidad antes de agregar al carrito');
    }
  }

  // Aplica búsqueda por texto Y filtro de marca al mismo tiempo
  private aplicarFiltros() {
    this.page = 1;
    // trim: los teclados de celular agregan un espacio al completar la palabra
    const buscado = sinTildes(this.filterPerfumes.trim());
    this.lstFiltrada = this.lstPerfumes.filter((perfume) => {
      const coincideMarca =
        !this.marcaSeleccionada ||
        this.marcaSeleccionada === 'Todas' ||
        perfume.marca === this.marcaSeleccionada;

      const coincideBusqueda =
        !buscado ||
        sinTildes(perfume.nombre).includes(buscado) ||
        sinTildes(perfume.marca).includes(buscado);

      return coincideMarca && coincideBusqueda;
    });
  }

  filteredPerfumes() {
    this.aplicarFiltros();
  }

  private guardarCarrito() {
    this.carrito.insertarConceptos(this.lstConceptos);
    this.carrito.insertarPerfumes(this.lstPerfumesFactura);
  }

  enviarDatosAFactura() {
    this.guardarCarrito();
    this.router.navigate(['pedido']);
  }

  getCantidad(event: any, perfume: Perfume) {
    const val = Number(event.target.value);
    this.cantidades[perfume.id] = val >= 0 ? Math.floor(val) : 0;
  }

  // CORRECCIÓN: recibe el perfume completo para acceder a stock e id correctamente
  addCantidad(perfume: Perfume) {
    if (perfume.stock > this.cantidades[perfume.id]) {
      this.cantidades[perfume.id]++;
    } else {
      this.showMessage(
        `Solo hay disponibles ${perfume.stock} unidades de ${perfume.nombre}`,
      );
    }
  }

  // CORRECCIÓN: recibe el perfume completo
  restarCantidad(perfume: Perfume) {
    if (this.cantidades[perfume.id] >= 1) {
      this.cantidades[perfume.id]--;
    }
  }

  // Obtiene la lista filtrada por marca (combina con búsqueda activa)
  getListaFiltrada(marca: string) {
    this.marcaSeleccionada = marca;
    this.aplicarFiltros();
  }

  // Obtiene las marcas únicas de los perfumes
  private getMarcas() {
    const lst: string[] = ['Todas'];
    this.lstPerfumes.forEach((perfume) => {
      if (!lst.includes(perfume.marca)) {
        lst.push(perfume.marca);
      }
    });
    this.lstMarcas = lst;
  }

  public closeModal() {}

  private showMessage(message: string) {
    this.snackBar.open(message, '✕', {
      duration: 4500,
      verticalPosition: 'bottom',
      panelClass: 'warning-snackbar',
    });
  }

  imagenes = [
    {
      url: 'assets/img/Pacco-Rabanne.jpeg',
      titulo: 'Paco Rabanne',
      descripcion: 'Fragancias icónicas con carácter',
    },
    {
      url: 'assets/img/Versace.jpeg',
      titulo: 'Versace',
      descripcion: 'Lujo y elegancia en cada gota',
    },
    {
      url: 'assets/img/Carolina-Herrera.jpg',
      titulo: 'Carolina Herrera',
      descripcion: 'Sofisticación atemporal',
    },
    {
      url: 'assets/img/Versace2.jpeg',
      titulo: 'Versace',
      descripcion: 'La esencia del glamour',
    },
    {
      url: 'assets/img/Pacco-Rabanne.jpeg',
      titulo: 'Paco Rabanne',
      descripcion: 'Audacia en estado puro',
    },
    {
      url: 'assets/img/Versace.jpeg',
      titulo: 'Versace',
      descripcion: 'Una fragancia, una historia',
    },
  ];
}
