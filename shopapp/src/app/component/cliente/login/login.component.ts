import { Component } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { Auth } from 'src/app/model/auth';
import { ClienteService } from 'src/app/services/cliente.service';
import { mensajeError } from 'src/app/services/api.interceptor';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {

  email: string;
  pass: string = "";

  constructor(private clientService: ClienteService,
              private router: Router,
              private snackBar: MatSnackBar){}

  login(){
    let data: Auth = { email: this.email, pass: this.pass };

    this.clientService.login(data).subscribe({
      next: (sesion) => {
        if (sesion.rol === 'admin') {
          this.router.navigate(['gestion']);
        } else if (localStorage.getItem('perfumes') != null) {
          this.router.navigate(['pedido']);
        } else {
          this.router.navigate(['home']);
        }
      },
      error: (error) => this.error(mensajeError(error)),
    });
  }

  private error(mensaje: string) {
    this.snackBar.open(mensaje,'',{
        duration: 4000,
        verticalPosition: "bottom",
        horizontalPosition: "center"

    });
}

}
