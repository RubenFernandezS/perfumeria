import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { DateAdapter } from '@angular/material/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { Concepto } from 'src/app/model/concepto';
import { Estado } from 'src/app/model/estado';
import { Pedido } from 'src/app/model/pedido';
import { mensajeError } from 'src/app/services/api.interceptor';
import { PedidoService } from 'src/app/services/pedido.service';
import { fechaParaApi } from 'src/app/shared/fecha-adapter';

@Component({
  selector: 'app-detalle',
  templateUrl: './detalle.component.html',
  styleUrls: ['./detalle.component.css']
})
export class DetalleComponent implements OnInit {

  public pedido?: Pedido = null;
  public estado: string = "";

  public concepto: Concepto = null;

  public pedidoForm;

  public conceptoForm;

  estados: Estado[] = [
    { id: 1, nombre: "Pendiente" },
    { id: 2, nombre: "Enviado" },
  ];


  @ViewChild("btnClose") btnClose : ElementRef;

  constructor(private pedidoService: PedidoService,
              private snackBar: MatSnackBar,
              private formBuilder: FormBuilder,
              private router: Router,
              private fechas: DateAdapter<Date>)
              {}

  ngOnInit(): void {
    this.pedido = this.getPedido;
    // Al recargar la página ya no se sabe cuál pedido era
    if (this.pedido == null) {
      this.router.navigate(['/gestion/pedidos']);
      return;
    }
    this.estado = this.pedido.estado;
    this.initFormPedido();
    this.initFormConcepto();
  }

  initFormPedido (){
    this.pedidoForm = this.formBuilder.group({
      fecha: [this.pedido?.fecha, [Validators.required]]
    })
  }

  initFormConcepto(){
    this.conceptoForm = this.formBuilder.group({
      cantidad: [this.concepto?.cantidad, [Validators.required, Validators.min(1), Validators.max(1000), Validators.pattern(/^\d+$/)]],
      precioUnitario: [this.concepto?.precioUnitario, [Validators.required, Validators.min(0)]]
    });
  }

  get getPedido(){
    return this.pedidoService.getPedido;
  }

  //Obtiene el estado selecionado 
  getEstado(event: any) {
    this.estado = event.value;
  }

  editPedido() {
    if (this.pedidoForm.invalid) return;
    // Si no se tocó, el control conserva el texto que mandó la API
    const fecha = this.fechas.deserialize(this.pedidoForm.get('fecha').value);
    this.pedidoService.updatePedidos({
      idFactura: this.pedido.idFactura,
      fecha: fechaParaApi(fecha),
      estado: this.estado,
    }).subscribe({
      next: () => {
        this.showMessage("Pedido Editado!");
        this.router.navigate(['/gestion/pedidos']);
      },
      error: (error) => this.showMessage(mensajeError(error)),
    });
  }

  editConcepto(){
    const concepto: Concepto = {
      ...this.concepto,
      cantidad: Number(this.conceptoForm.get('cantidad').value),
      precioUnitario: Number(this.conceptoForm.get('precioUnitario').value),
    };

    this.pedidoService.updateConcepto(concepto).subscribe({
      next: () => {
        this.showMessage("Concepto Editado");
        this.recargar();
        this.cerrarModal();
      },
      error: (error) => this.showMessage(mensajeError(error)),
    });
  }

  private recargar() {
    this.pedidoService.getPedidoEspecifico(this.pedido.idFactura).subscribe({
      next: (pedido) => this.pedido = pedido,
      error: (error) => this.showMessage(mensajeError(error)),
    });
  }

  getConcepto(concepto: Concepto){
    this.concepto = concepto;
    this.initFormConcepto();
  }

  deleteConcepto(id: number){
    if (!confirm('¿Eliminar este artículo del pedido?')) return;
    this.pedidoService.deleteConcepto(id).subscribe({
      next: () => {
        this.showMessage("Concepto Eliminado con Éxito");
        this.recargar();
      },
      error: (error) => this.showMessage(mensajeError(error)),
    });
  }

  public cerrarModal() {
    this.concepto = null;
    this.conceptoForm.reset();
    this.btnClose.nativeElement.click();

  }

  private showMessage(message: string) {
    this.snackBar.open(message, '', {
      duration: 4500
    });
  }
}
