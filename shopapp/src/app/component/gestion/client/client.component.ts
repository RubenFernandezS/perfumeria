import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Address } from 'src/app/model/address';
import { Cliente } from 'src/app/model/cliente';
import { Demo } from 'src/app/model/demo';
import { ResponseClientBackend } from 'src/app/model/responseClientBackend';
import { mensajeError } from 'src/app/services/api.interceptor';
import { ClienteService } from 'src/app/services/cliente.service';
import { DemoService } from 'src/app/services/demo.service';

@Component({
  selector: 'app-client',
  templateUrl: './client.component.html',
  styleUrls: ['./client.component.css'],
})
export class ClientComponent implements OnInit {
  public loading: boolean = false;
  public lstClients: Cliente[] = [];
  public address?: Address = null;
  public client?: Cliente = null;

  public clientForm;
  public demo?: Demo | null;

  @ViewChild('btnClose') btnClose: ElementRef;

  constructor(
    private clientService: ClienteService,
    private snackBar: MatSnackBar,
    private formBuilder: FormBuilder,
    private demoService: DemoService
  ) {}

  ngOnInit(): void {
    this.demoService.demo.subscribe((demo) => (this.demo = demo));
    this.getClients();
    this.initFormBuilder();
  }

  initFormBuilder() {
    this.clientForm = this.formBuilder.group({
      nombre: [
        this.client?.name || '',
        [Validators.required, Validators.maxLength(80)],
      ],
      apellido: [
        this.client?.apellido || '',
        [Validators.required, Validators.maxLength(80)],
      ],
      email: [
        this.client?.email || '',
        [Validators.required, Validators.email, Validators.maxLength(100)],
      ],
      contrasenia: ['', [Validators.minLength(8), Validators.maxLength(100)]],
      codigoPostal: [
        this.address?.codigoPostal || '',
        [Validators.required, Validators.maxLength(20)],
      ],
      provincia: [
        this.address?.provincia || '',
        [Validators.required, Validators.maxLength(15)],
      ],
      canton: [
        this.address?.canton || '',
        [Validators.required, Validators.maxLength(20)],
      ],
      distrito: [
        this.address?.distrito || '',
        [Validators.required, Validators.maxLength(20)],
      ],
      detalles: [
        this.address?.detalles || '',
        [Validators.required, Validators.maxLength(500)],
      ],
      telefono: [
        this.client?.telefono || '',
        [Validators.required, Validators.maxLength(10)],
      ],
      estado: [this.client?.estado || 'Activo', Validators.required],
      rol: [this.client?.rol || 'client', Validators.required],
    });
  }

  getClients() {
    this.loading = true;
    this.clientService.getAllClient().subscribe({
      next: (clients) => {
        this.loading = false;
        this.lstClients = clients;
      },
      error: (error) => {
        this.loading = false;
        this.showMessage(mensajeError(error));
      },
    });
  }

  getClient(client: Cliente) {
    this.client = client;
    this.address = client.address;
    this.initFormBuilder();
  }

  deleteClient(idcliente: number) {
    if (!confirm('¿Eliminar este cliente? Si tiene pedidos, quedará inactivo.')) return;
    this.clientService.deleteClient(idcliente).subscribe({
      next: (res) => {
        this.showMessage(res.mensaje);
        this.getClients();
      },
      error: (error) => this.showMessage(mensajeError(error)),
    });
  }

  //Para editar un cliente
  editClient() {
    let newClient = this.InitClient();

    let response: ResponseClientBackend = {
      message: 'Enviada',
      cliente: newClient,
    };

    this.clientService.updateClient(response).subscribe({
      next: () => {
        this.showMessage('Cliente editado exitosamente');
        this.cerrarModal();
        this.getClients();
      },
      error: (error) => this.showMessage(mensajeError(error)),
    });
  }

  //Inicializa el cliente
  private InitClient(): Cliente {
    let address: Address = {
      idAddress: this.client.address?.idAddress ?? 0,
      codigoPostal: this.clientForm.get('codigoPostal').value,
      provincia: this.clientForm.get('provincia').value,
      canton: this.clientForm.get('canton').value,
      distrito: this.clientForm.get('distrito').value,
      detalles: this.clientForm.get('detalles').value,
      estado: 'Activo',
    };

    let newClient: Cliente = {
      idcliente: this.client.idcliente,
      name: this.clientForm.get('nombre').value,
      apellido: this.clientForm.get('apellido').value,
      email: this.clientForm.get('email').value,
      contrasenia: this.clientForm.get('contrasenia').value,
      telefono: this.clientForm.get('telefono').value,
      estado: this.clientForm.get('estado').value,
      rol: this.clientForm.get('rol').value,
      address: address,
    };
    return newClient;
  }

  //Cerral del Modal de Agregar y Editar Perfumes
  public cerrarModal() {
    this.client = null;
    this.initFormBuilder();
    this.clientForm.reset();
    this.btnClose.nativeElement.click();
  }

  private showMessage(message: string) {
    this.snackBar.open(message, '', {
      duration: 4500,
    });
  }
}
