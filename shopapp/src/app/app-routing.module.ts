import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { HomeComponent } from './component/home/home.component';
import { FichaComponent } from './component/ficha/ficha.component';
import { EditarPerfumeComponent } from './component/gestion/editar-perfume/editar-perfume.component';
import { ErrorComponent } from './component/error/error.component';
import { GestionComponent } from './component/gestion/gestion.component';
import { PerfumesComponent } from './component/gestion/perfumes/perfumes.component';
import { PedidoComponent } from './component/pedido/pedido.component';
import { ClienteComponent } from './component/cliente/cliente.component';
import { FinPedidoComponent } from './component/fin-pedido/fin-pedido.component';
import { MisPedidosComponent } from './component/mis-pedidos/mis-pedidos.component';
import { LoginComponent } from './component/cliente/login/login.component';
import { ClientComponent } from './component/gestion/client/client.component';
import { PedidosComponent } from './component/gestion/pedidos/pedidos.component';
import { adminGuard } from './services/admin.guard';
import { sesionGuard } from './services/sesion.guard';
import { DetalleComponent } from './component/gestion/pedidos/detalle/detalle.component';

const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'home', component: HomeComponent },
  { path: 'perfume/:id', component: FichaComponent },
  { path: 'pedido', component: PedidoComponent },
  { path: 'cliente', component: ClienteComponent },
  { path: 'finPedido', component: FinPedidoComponent },
  { path: 'mis-pedidos', component: MisPedidosComponent, canActivate: [sesionGuard] },
  { path: 'login', component: LoginComponent },
  {
    path: 'gestion',
    component: GestionComponent,
    canActivate: [adminGuard],
    children: [
      { path: '', redirectTo: 'pedidos', pathMatch: 'full' },
      { path: 'perfumes', component: PerfumesComponent },
      { path: 'perfumes/:id', component: EditarPerfumeComponent }, // o "nuevo"
      { path: 'client', component: ClientComponent },
      { path: 'pedidos', component: PedidosComponent },
      { path: 'pedidos/:id', component: DetalleComponent },
    ],
  },

  { path: '**', component: ErrorComponent },
];

@NgModule({
  imports: [
    // reload: "Catálogo" vuelve a bajar hasta la lista aunque ya se esté en la portada
    RouterModule.forRoot(routes, {
      scrollPositionRestoration: 'enabled',
      anchorScrolling: 'enabled',
      onSameUrlNavigation: 'reload',
    }),
  ],
  exports: [RouterModule],
})
export class AppRoutingModule {}
