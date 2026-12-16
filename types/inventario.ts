export interface Bien {
  id: number;
  nro_item: number;
  placa: string;
  predio: string;
  edificio: string;
  piso: string;
  ambiente: string;
  descripcion: string;
  codigo_ant: string | null;
  placa_ant: string | null;
  obs_notas: string | null;
  foto_url: string | null;
  de_baja: boolean;
}