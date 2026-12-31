import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { Address } from 'src/app/model/address';
import { Cliente } from 'src/app/model/cliente';
import { mensajeError } from 'src/app/services/api.interceptor';
import { ClienteService } from 'src/app/services/cliente.service';

@Component({
  selector: 'app-cliente',
  templateUrl: './cliente.component.html',
  styleUrls: ['./cliente.component.css'],
})
export class ClienteComponent implements OnInit {
  public loading: boolean = false;
  public client?: Cliente = null;
  public address?: Address = null;

  public clientForm;

  @ViewChild('btnClose') btnClose: ElementRef;
  constructor(
    private clienteService: ClienteService,
    private snackBar: MatSnackBar,
    private formBuilder: FormBuilder,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.initFormBuilder();
  }

  initFormBuilder() {
    this.clientForm = this.formBuilder.group({
      idcliente: ['', [Validators.required]],
      nombre: ['', [Validators.required, Validators.maxLength(80)]],
      apellido: ['', [Validators.required, Validators.maxLength(80)]],
      email: [
        '',
        [Validators.required, Validators.email, Validators.maxLength(100)],
      ],
      contrasenia: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(100)]],
      codigoPostal: ['', [Validators.required, Validators.maxLength(20)]],
      provincia: ['', [Validators.required, Validators.maxLength(15)]],
      canton: ['', [Validators.required, Validators.maxLength(20)]],
      distrito: ['', [Validators.required, Validators.maxLength(20)]],
      detalles: ['', [Validators.required, Validators.maxLength(200)]],
      telefono: ['', [Validators.required, Validators.maxLength(10)]],
    });
  }

  createClient() {
    if (this.loading) return;
    this.loading = true;
    this.clienteService.createCliente(this.InitClient()).subscribe({
      next: () => {
        this.showMessage('Registro Exitoso');
        this.router.navigate(['pedido']);
      },
      error: (error) => {
        this.loading = false;
        this.showMessage(mensajeError(error));
      },
    });
  }

  private InitClient(): Cliente {
    let address: Address = {
      idAddress: 0,
      codigoPostal: this.clientForm.get('codigoPostal').value,
      provincia: this.clientForm.get('provincia').value,
      canton: this.clientForm.get('canton').value,
      distrito: this.clientForm.get('distrito').value,
      detalles: this.clientForm.get('detalles').value,
      estado: 'Activo',
    };

    let newClient: Cliente = {
      idcliente: this.clientForm.get('idcliente').value,
      name: this.clientForm.get('nombre').value,
      apellido: this.clientForm.get('apellido').value,
      email: this.clientForm.get('email').value,
      contrasenia: this.clientForm.get('contrasenia').value,
      telefono: this.clientForm.get('telefono').value,
      address: address,
      estado: 'Activo',
      rol: 'client',
    };
    return newClient;
  }

  close() {
    this.router.navigate(['pedido']);
  }

  private showMessage(message: string) {
    this.snackBar.open(message, '', {
      duration: 4500,
    });
  }
}
