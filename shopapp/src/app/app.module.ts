import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';

import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { apiInterceptor } from './services/api.interceptor';

import { SharedModule } from './shared/shared.module';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HeaderComponent } from './component/header/header.component';
import { FooterComponent } from './component/footer/footer.component';
import { HomeComponent } from './component/home/home.component';
import { ErrorComponent } from './component/error/error.component';

import { MatInputModule } from '@angular/material/input';
import { GestionComponent } from './component/gestion/gestion.component';
import { PerfumesComponent } from './component/gestion/perfumes/perfumes.component';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { NgxPaginationModule } from 'ngx-pagination';
import { FilterPipe } from './pipes/filter.pipe';
import { FotoDirective } from './shared/foto.directive';
import {
  MAT_RADIO_DEFAULT_OPTIONS,
  MatRadioModule,
} from '@angular/material/radio';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { TooltipPosition, MatTooltipModule } from '@angular/material/tooltip';

import { PedidoComponent } from './component/pedido/pedido.component';
import { ClienteComponent } from './component/cliente/cliente.component';
import { FinPedidoComponent } from './component/fin-pedido/fin-pedido.component';
import { LoginComponent } from './component/cliente/login/login.component';
import { ClientComponent } from './component/gestion/client/client.component';
import { PedidosComponent } from './component/gestion/pedidos/pedidos.component';
import { DetalleComponent } from './component/gestion/pedidos/detalle/detalle.component';
import { MatIconModule } from '@angular/material/icon';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MatDatepickerIntl, MatDatepickerModule } from '@angular/material/datepicker';
import { CALENDARIO_EN_ESPANOL, FORMATOS_FECHA, FechaAdapter } from './shared/fecha-adapter';

@NgModule({
  declarations: [
    AppComponent,
    HeaderComponent,
    FooterComponent,
    HomeComponent,
    ErrorComponent,
    GestionComponent,
    PerfumesComponent,
    FilterPipe,
    FotoDirective,
    PedidoComponent,
    ClienteComponent,
    FinPedidoComponent,
    LoginComponent,
    ClientComponent,
    PedidosComponent,
    DetalleComponent,
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    BrowserAnimationsModule,
    SharedModule,
    MatInputModule,
    FormsModule,
    ReactiveFormsModule,
    MatSelectModule,
    MatFormFieldModule,
    MatInputModule,
    MatRadioModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatIconModule,
    MatDatepickerModule,
    NgxPaginationModule,
  ],
  providers: [
    provideHttpClient(withInterceptors([apiInterceptor])),
    // Fechas en día/mes/año; la moneda sigue con la configuración de Angular
    { provide: MAT_DATE_LOCALE, useValue: 'es-CR' },
    { provide: DateAdapter, useClass: FechaAdapter },
    { provide: MAT_DATE_FORMATS, useValue: FORMATOS_FECHA },
    { provide: MatDatepickerIntl, useValue: CALENDARIO_EN_ESPANOL },
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
