import { Injectable } from '@angular/core';
import { Perfume } from '../model/perfume';
import { BehaviorSubject, Observable } from 'rxjs';
import { Concepto } from '../model/concepto';

@Injectable({
  providedIn: 'root'
})
export class CarritoComprasService {

  public get obtenerConceptos(): Concepto[] {
    return JSON.parse(localStorage.getItem('conceptos'));
  }

  public get obtenerPerfumes(): Perfume[] {
    return JSON.parse(localStorage.getItem('perfumes'));
  }

  public insertarConceptos( conceptos: Concepto[] ){
    localStorage.setItem('conceptos', JSON.stringify(conceptos));
  }

  public insertarPerfumes( perfumes: Perfume[] ){
    localStorage.setItem('perfumes',JSON.stringify(perfumes));
  }  

  public deletePerfumes(){
    localStorage.removeItem('perfumes');
  }

  public deleteConceptos(){
    localStorage.removeItem('conceptos');
  }
}
