import { IsBoolean, IsInt, IsOptional, IsString, Matches } from 'class-validator';

export class CrearCitaDto {
  @IsInt()
  negocio_id: number;

  @IsInt()
  servicio_id: number;

  // Opcional en Básico. Ver pendiente empleado_id A/B/C para duplicados.
  @IsOptional()
  @IsInt()
  empleado_id?: number;

  // ISO, ej. 2026-12-01T10:00:00
  @IsString()
  fecha_hora: string;

  @IsString()
  cliente_nombre: string;

  @IsString()
  cliente_whatsapp: string;

  // Checkbox de consentimiento: debe ser true para avanzar.
  @IsBoolean()
  consentimiento: boolean;

  @Matches(/^\d{4}-\d{2}$/)
  aviso_version: string; // ej. '2025-11'
}
