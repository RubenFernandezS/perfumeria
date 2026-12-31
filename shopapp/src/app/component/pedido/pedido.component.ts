import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { formatCurrency } from '@angular/common';
import {
  MatSnackBar,
  MatSnackBarRef,
  TextOnlySnackBar,
} from '@angular/material/snack-bar';
import { Concepto } from 'src/app/model/concepto';
import { Perfume } from 'src/app/model/perfume';
import { NgForm } from '@angular/forms';
import { CarritoComprasService } from 'src/app/services/carrito-compras.service';
import { Sesion } from 'src/app/model/sesion';
import { mensajeError } from 'src/app/services/api.interceptor';
import { ClienteService } from 'src/app/services/cliente.service';
import { Router } from '@angular/router';
import { PedidoService } from 'src/app/services/pedido.service';
import { PerfumeService } from 'src/app/services/perfume.service';
import { ivaIncluidoEnCentimos } from 'src/app/shared/iva';
import { Demo } from 'src/app/model/demo';
import { DemoService } from 'src/app/services/demo.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-pedido',
  templateUrl: './pedido.component.html',
  styleUrls: ['./pedido.component.css'],
})
export class PedidoComponent implements OnInit, OnDestroy {
  public lstPerfumes: Perfume[];
  public lstConceptos: Concepto[];
  public client: Sesion = null;
  public enviando: boolean = false;
  public total: number = 0;
  public subtotalSinIva: number = 0;
  public ivaIncluido: number = 0;
  public hayDesglose: boolean = true;
  public actualizando: boolean = false;
  public avisos: string[] = [];
  public demo?: Demo | null;

  private catalogo: Subscription;
  private ultimoBorrado = 0;
  private avisoBorrado: MatSnackBarRef<TextOnlySnackBar>;

  @ViewChild('txtCantidad') txtCantidad: NgForm;

  constructor(
    private snackBar: MatSnackBar,
    private carrito: CarritoComprasService,
    private clientServices: ClienteService,
    private pedidoServices: PedidoService,
    private perfumeServices: PerfumeService,
    private route: Router,
    private demoService: DemoService
  ) {}

  ngOnInit() {
    this.demoService.demo.subscribe((demo) => (this.demo = demo));
    this.getDatos();
    this.calcularTotal();
    this.getClient();
    this.actualizarConCatalogo();
  }

  ngOnDestroy() {
    // Una respuesta tardía cambiaría el carrito sin que se vean los avisos
    this.catalogo?.unsubscribe();
    // Fuera de esta pantalla "Deshacer" sobrescribiría el carrito con una copia vieja
    this.avisoBorrado?.dismiss();
  }

  getClient() {
    this.clientServices.client.subscribe((res) => {
      this.client = res;
    });
  }

  getDatos() {
    const { perfumes, conceptos } = this.carrito.leerCarrito();
    this.lstPerfumes = perfumes;
    this.lstConceptos = conceptos;
  }

  calcularTotal() {
    let total = 0;
    let iva = 0;
    this.lstConceptos.forEach((concepto, i) => {
      const linea = Math.round(concepto.cantidad * concepto.precioUnitario * 100);
      total += linea;
      iva += ivaIncluidoEnCentimos(linea, this.lstPerfumes[i].iva);
    });
    this.total = total / 100;
    this.ivaIncluido = iva / 100;
    this.subtotalSinIva = (total - iva) / 100;
    // Sin la tasa de algún artículo es preferible no mostrar un desglose falso
    this.hayDesglose = this.lstPerfumes.every((p) => typeof p.iva === 'number');
  }

  /** El carrito guardado puede ser viejo: se compara con el catálogo para mostrar el cobro real. */
  private actualizarConCatalogo() {
    if (this.lstConceptos.length === 0) return;
    this.actualizando = true;
    this.catalogo = this.perfumeServices.getPerfume().subscribe({
      next: (perfumes) => {
        this.actualizando = false;
        this.aplicarCatalogo(perfumes);
      },
      error: () => {
        this.actualizando = false;
        this.avisos = [
          'No se pudieron verificar los precios y las existencias. Se muestra el carrito guardado; se revisarán al confirmar.',
        ];
      },
    });
  }

  private aplicarCatalogo(catalogo: Perfume[]) {
    const perfumes: Perfume[] = [];
    const conceptos: Concepto[] = [];
    const avisos: string[] = [];
    const precio = (monto: number) => formatCurrency(monto, 'en-US', '₡', 'CRC');

    this.lstConceptos.forEach((concepto, i) => {
      const anterior = this.lstPerfumes[i];
      const vigente = catalogo.find((p) => p.id === concepto.idPerfume);
      if (!vigente || vigente.stock < 1) {
        avisos.push(`${anterior.nombre} ya no está disponible y se quitó del carrito.`);
        return;
      }

      if (vigente.precioVenta !== anterior.precioVenta) {
        avisos.push(
          `El precio de ${vigente.nombre} cambió de ${precio(anterior.precioVenta)} a ${precio(vigente.precioVenta)}.`
        );
      }
      const cantidad = Math.min(concepto.cantidad, vigente.stock);
      if (cantidad < concepto.cantidad) {
        avisos.push(`La cantidad de ${vigente.nombre} se ajustó a ${cantidad}, que es lo disponible.`);
      }

      perfumes.push(vigente);
      conceptos.push({
        ...concepto,
        cantidad,
        precioUnitario: vigente.precioVenta,
        subtotal: vigente.precioVenta * cantidad,
      });
    });

    this.lstPerfumes = perfumes;
    this.lstConceptos = conceptos;
    this.avisos = avisos;
    this.guardarCarrito();
  }

  private guardarCarrito() {
    this.carrito.insertarConceptos(this.lstConceptos);
    this.carrito.insertarPerfumes(this.lstPerfumes);
    this.getDatos();
    this.calcularTotal();
  }

  confirmOrder() {
    if (this.enviando || this.actualizando) return;
    this.enviando = true;
    this.avisoBorrado?.dismiss();
    this.pedidoServices.AddFactura(this.lstConceptos).subscribe({
      next: (pedido) => {
        // El pedido devuelto solo trae el id de cada perfume
        const nombres: { [id: number]: string } = {};
        this.lstPerfumes.forEach((p) => (nombres[p.id] = p.nombre));
        this.carrito.deleteConceptos();
        this.carrito.deletePerfumes();
        this.route.navigate(['/finPedido'], { state: { pedido, nombres } });
      },
      error: (error) => {
        this.enviando = false;
        this.showMessage(mensajeError(error));
      },
    });
  }

  addCantidad(i: number) {
    if (this.lstPerfumes[i].stock > this.lstConceptos[i].cantidad) {
      this.lstConceptos[i].cantidad++;
      this.guardarCarrito();
    } else {
      this.showMessage(
        'Solo hay disponibles ' +
          this.lstPerfumes[i].stock +
          ' perfumes ' +
          this.lstPerfumes[i].nombre
      );
    }
  }

  restarCantidad(i: number) {
    // Para quitar el artículo está la basura: aquí un clic de más lo borraba
    if (this.lstConceptos[i].cantidad <= 1) return;
    if (this.lstPerfumes[i].stock >= this.lstConceptos[i].cantidad) {
      this.lstConceptos[i].cantidad--;
      this.guardarCarrito();
    } else {
      this.showMessage(
        'Solo hay disponibles ' +
          this.lstPerfumes[i].stock +
          ' perfumes ' +
          this.lstPerfumes[i].nombre
      );
    }
  }

  actualizarLista(event: any, i: number) {
    if (this.lstPerfumes[i].stock >= event.target.value) {
      if (event.target.value >= 1) {
        this.lstConceptos[i].cantidad = Math.floor(Number(event.target.value));
        this.guardarCarrito();
      } else {
        this.showMessage('Debe ingresar una cantidad mayor a 0');
      }
    } else {
      this.showMessage(
        'Solo hay disponibles ' +
          this.lstPerfumes[i].stock +
          ' perfumes ' +
          this.lstPerfumes[i].nombre
      );
    }
  }

  eliminarArticulo(i: number, evento: MouseEvent) {
    // En un doble clic la fila siguiente ocupa el lugar y recibiría el segundo
    if (evento.detail > 1 || Date.now() - this.ultimoBorrado < 500) return;
    this.ultimoBorrado = Date.now();

    const [perfume] = this.lstPerfumes.splice(i, 1);
    const [concepto] = this.lstConceptos.splice(i, 1);
    this.guardarCarrito();

    this.avisoBorrado = this.snackBar.open(`${perfume.nombre} se quitó del carrito`, 'Deshacer', {
      duration: 8000,
      verticalPosition: 'top',
    });
    this.avisoBorrado.onAction().subscribe(() => this.restaurarArticulo(i, perfume, concepto));
  }

  private restaurarArticulo(posicion: number, perfume: Perfume, concepto: Concepto) {
    if (this.lstConceptos.some((c) => c.idPerfume === concepto.idPerfume)) return;
    this.lstPerfumes.splice(posicion, 0, perfume);
    this.lstConceptos.splice(posicion, 0, concepto);
    this.guardarCarrito();
  }

  private showMessage(message: string) {
    this.snackBar.open(message, '', {
      duration: 4500,
      verticalPosition: 'top',
    });
  }
}
