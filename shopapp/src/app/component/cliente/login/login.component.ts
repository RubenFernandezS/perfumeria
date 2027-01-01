import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { Auth } from 'src/app/model/auth';
import { Demo } from 'src/app/model/demo';
import { ClienteService } from 'src/app/services/cliente.service';
import { DemoService } from 'src/app/services/demo.service';
import { mensajeError } from 'src/app/services/api.interceptor';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class LoginComponent implements OnInit {

  email: string;
  pass: string = "";
  // undefined mientras no se sabe: no se muestra ni el formulario ni los botones
  demo?: Demo | null;
  entrando = false;

  constructor(private clientService: ClienteService,
              private router: Router,
              private ruta: ActivatedRoute,
              private snackBar: MatSnackBar,
              private demoService: DemoService){}

  ngOnInit(){
    this.demoService.demo.subscribe((demo) => (this.demo = demo));
  }

  entrarDemo(email: string){
    // Un doble clic enviaría la entrada dos veces
    if (this.entrando) return;
    this.entrando = true;
    this.email = email;
    this.pass = this.demo.clave;
    this.login();
  }

  login(){
    let data: Auth = { email: this.email, pass: this.pass };

    this.clientService.login(data).subscribe({
      next: (sesion) => {
        if (sesion.rol === 'admin') {
          this.router.navigate(['gestion']);
        } else if (this.ruta.snapshot.queryParamMap.get('volver') === 'mis-pedidos') {
          this.router.navigate(['mis-pedidos']);
        } else if (localStorage.getItem('perfumes') != null) {
          this.router.navigate(['pedido']);
        } else {
          this.router.navigate(['home']);
        }
      },
      error: (error) => {
        this.entrando = false;
        this.error(mensajeError(error));
      },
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
