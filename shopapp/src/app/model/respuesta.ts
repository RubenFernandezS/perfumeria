import { Foto } from "./foto";
import { Perfume } from "./perfume";

export interface Respuesta {
    mensaje: string;    
    foto: Foto;
    perfume: Perfume;
}