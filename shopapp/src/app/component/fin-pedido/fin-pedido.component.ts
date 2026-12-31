import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Pedido } from 'src/app/model/pedido';

@Component({
  selector: 'app-fin-pedido',
  templateUrl: './fin-pedido.component.html',
  styleUrls: ['./fin-pedido.component.css']
})
export class FinPedidoComponent implements OnInit {

  public pedido: Pedido = null;
  public nombres: { [id: number]: string } = {};

  constructor(private router: Router){}

  ngOnInit(): void {
    // El state queda en el historial del navegador, así que sobrevive a una recarga
    const { pedido, nombres } = history.state ?? {};
    if (!pedido?.lstConceptos) {
      this.router.navigate(['/home'], { replaceUrl: true });
      return;
    }
    this.pedido = pedido;
    this.nombres = nombres ?? {};
  }

}
