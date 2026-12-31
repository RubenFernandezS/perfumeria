import { Component, OnInit, ViewChild } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Concepto } from 'src/app/model/concepto';
import { Perfume } from 'src/app/model/perfume';
import { NgForm } from '@angular/forms';
import { CarritoComprasService } from 'src/app/services/carrito-compras.service';
import { Sesion } from 'src/app/model/sesion';
import { mensajeError } from 'src/app/services/api.interceptor';
import { ClienteService } from 'src/app/services/cliente.service';
import { Router } from '@angular/router';
import { PedidoService } from 'src/app/services/pedido.service';

@Component({
  selector: 'app-pedido',
  templateUrl: './pedido.component.html',
  styleUrls: ['./pedido.component.css'],
})
export class PedidoComponent implements OnInit {
  public lstPerfumes: Perfume[];
  public lstConceptos: Concepto[];
  public client: Sesion = null;
  public enviando: boolean = false;
  public total: number = 0;

  @ViewChild('txtCantidad') txtCantidad: NgForm;

  constructor(
    private snackBar: MatSnackBar,
    private carrito: CarritoComprasService,
    private clientServices: ClienteService,
    private pedidoServices: PedidoService,
    private route: Router
  ) {}

  ngOnInit() {
    this.total = 0;
    this.getDatos();
    this.calcularTotal();
    this.getClient();
  }

  getClient() {
    this.clientServices.client.subscribe((res) => {
      this.client = res;
    });
  }

  getDatos() {
    this.lstConceptos = this.carrito.obtenerConceptos ?? [];
    this.lstPerfumes = this.carrito.obtenerPerfumes ?? [];
  }

  calcularTotal() {
    if (this.lstConceptos != null) {
      this.lstConceptos.forEach((perfume) => {
        this.total = this.total + perfume.cantidad * perfume.precioUnitario;
      });
    }
  }

  confirmOrder() {
    if (this.enviando) return;
    this.enviando = true;
    this.pedidoServices.AddFactura(this.lstConceptos).subscribe({
      next: () => {
        this.carrito.deleteConceptos();
        this.carrito.deletePerfumes();
        this.route.navigate(['/finPedido']);
      },
      error: (error) => {
        this.enviando = false;
        this.showMessage(mensajeError(error));
        if (error.status === 401) {
          this.clientServices.logout();
          this.route.navigate(['/login']);
        }
      },
    });
  }

  addCantidad(i: number) {
    if (this.lstPerfumes[i].stock > this.lstConceptos[i].cantidad) {
      this.lstConceptos[i].cantidad++;
      this.carrito.insertarConceptos(this.lstConceptos);
      this.getDatos();
      this.total = 0;
      this.calcularTotal();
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
    if (this.lstPerfumes[i].stock >= this.lstConceptos[i].cantidad) {
      if (this.lstConceptos[i].cantidad - 1 > 0) {
        this.lstConceptos[i].cantidad--;
        this.carrito.insertarConceptos(this.lstConceptos);
        this.getDatos();
        this.total = 0;
        this.calcularTotal();
      } else {
        this.eliminarArticulo(i);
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

  actualizarLista(event: any, i: number) {
    if (this.lstPerfumes[i].stock >= event.target.value) {
      if (event.target.value >= 1) {
        this.lstConceptos[i].cantidad = Math.floor(Number(event.target.value));
        this.carrito.insertarConceptos(this.lstConceptos);
        this.getDatos();
        this.total = 0;
        this.calcularTotal();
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

  eliminarArticulo(i: number) {
    this.lstConceptos.splice(i, 1);
    this.lstPerfumes.splice(i, 1);

    this.carrito.insertarConceptos(this.lstConceptos);
    this.carrito.insertarPerfumes(this.lstPerfumes);
    this.getDatos();
    this.total = 0;
    this.calcularTotal();
  }

  private showMessage(message: string) {
    this.snackBar.open(message, '', {
      duration: 4500,
      verticalPosition: 'top',
    });
  }
}
