import { Component } from '@angular/core';
import { CarritoComprasService } from 'src/app/services/carrito-compras.service';

@Component({
  selector: 'app-fin-pedido',
  templateUrl: './fin-pedido.component.html',
  styleUrls: ['./fin-pedido.component.css']
})
export class FinPedidoComponent {

  constructor(private carrito: CarritoComprasService){}

  vaciarCarrito(){
    this.carrito.deleteConceptos();
    this.carrito.deletePerfumes();
  }

}
