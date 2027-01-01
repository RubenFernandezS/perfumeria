import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { CeldaPerfumeComponent } from './component/celda-perfume/celda-perfume.component';
import { ClienteComponent } from './component/cliente/cliente.component';
import { LoginComponent } from './component/cliente/login/login.component';
import { ErrorComponent } from './component/error/error.component';
import { FichaComponent } from './component/ficha/ficha.component';
import { FinPedidoComponent } from './component/fin-pedido/fin-pedido.component';
import { FooterComponent } from './component/footer/footer.component';
import { AvisoGestionComponent } from './component/gestion/aviso-gestion.component';
import { ClientComponent } from './component/gestion/client/client.component';
import { EditarPerfumeComponent } from './component/gestion/editar-perfume/editar-perfume.component';
import { GestionComponent } from './component/gestion/gestion.component';
import { DetalleComponent } from './component/gestion/pedidos/detalle/detalle.component';
import { PedidosComponent } from './component/gestion/pedidos/pedidos.component';
import { PerfumesComponent } from './component/gestion/perfumes/perfumes.component';
import { HeaderComponent } from './component/header/header.component';
import { HomeComponent } from './component/home/home.component';
import { LogoComponent } from './component/logo/logo.component';
import { MisPedidosComponent } from './component/mis-pedidos/mis-pedidos.component';
import { PedidoComponent } from './component/pedido/pedido.component';
import { apiInterceptor } from './services/api.interceptor';
import { ErrorCampoComponent } from './shared/error-campo.component';
import { FotoDirective } from './shared/foto.directive';
import { PrecioPipe } from './shared/precio.pipe';

@NgModule({
  declarations: [
    AppComponent,
    HeaderComponent,
    FooterComponent,
    LogoComponent,
    HomeComponent,
    CeldaPerfumeComponent,
    FichaComponent,
    PedidoComponent,
    FinPedidoComponent,
    MisPedidosComponent,
    LoginComponent,
    ClienteComponent,
    ErrorComponent,
    GestionComponent,
    AvisoGestionComponent,
    PedidosComponent,
    DetalleComponent,
    PerfumesComponent,
    EditarPerfumeComponent,
    ClientComponent,
    ErrorCampoComponent,
    FotoDirective,
    PrecioPipe,
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    FormsModule,
    ReactiveFormsModule,
    MatSnackBarModule,
  ],
  providers: [provideHttpClient(withInterceptors([apiInterceptor]))],
  bootstrap: [AppComponent],
})
export class AppModule {}
