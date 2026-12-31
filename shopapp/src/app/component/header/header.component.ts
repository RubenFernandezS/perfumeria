import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Sesion } from 'src/app/model/sesion';
import { ClienteService } from 'src/app/services/cliente.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css'],
})
export class HeaderComponent implements OnInit {
  public client: Sesion;

  constructor(private clientService: ClienteService, private router: Router) {
    this.clientService.client.subscribe((res) => {
      this.client = res;
    });
  }

  ngOnInit(): void {}

  logout() {
    this.clientService.logout();
    this.router.navigate(['/home']);
  }
}
