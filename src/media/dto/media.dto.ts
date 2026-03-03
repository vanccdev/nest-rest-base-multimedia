import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// ─────────────────────────────────────
// DTOs de imágenes
// ─────────────────────────────────────

export class ResizeImageDto {
  @ApiPropertyOptional({ example: 800, description: 'Ancho en píxeles' })
  width?: number;

  @ApiPropertyOptional({ example: 600, description: 'Alto en píxeles' })
  height?: number;

  @ApiPropertyOptional({
    enum: ['cover', 'contain', 'fill', 'inside', 'outside'],
    default: 'inside',
    description: 'Modo de ajuste al reescalar',
  })
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
}

export class CompressImageDto {
  @ApiPropertyOptional({ example: 75, minimum: 1, maximum: 100, description: 'Calidad de compresión (1–100)' })
  quality?: number;

  @ApiPropertyOptional({ enum: ['jpeg', 'png', 'webp', 'avif'], default: 'jpeg' })
  format?: 'jpeg' | 'png' | 'webp' | 'avif';
}

export class ProcessImageDto extends ResizeImageDto {
  @ApiPropertyOptional({ example: 80, minimum: 1, maximum: 100 })
  quality?: number;

  @ApiPropertyOptional({ enum: ['jpeg', 'png', 'webp', 'avif'], default: 'webp' })
  format?: 'jpeg' | 'png' | 'webp' | 'avif';
}

// ─────────────────────────────────────
// DTOs de video
// ─────────────────────────────────────

export class ResizeVideoDto {
  @ApiPropertyOptional({ example: 1280, description: 'Ancho en píxeles' })
  width?: number;

  @ApiPropertyOptional({ example: 720, description: 'Alto en píxeles' })
  height?: number;
}

export class CompressVideoDto {
  @ApiPropertyOptional({
    example: 26,
    minimum: 0,
    maximum: 51,
    description: 'Constant Rate Factor: menor = mejor calidad. Recomendado: 23–28',
  })
  crf?: number;

  @ApiPropertyOptional({
    enum: ['ultrafast', 'superfast', 'veryfast', 'faster', 'fast', 'medium', 'slow'],
    default: 'fast',
    description: 'Velocidad de codificación (más lento = mejor compresión)',
  })
  preset?: 'ultrafast' | 'superfast' | 'veryfast' | 'faster' | 'fast' | 'medium' | 'slow';
}

export class ProcessVideoDto {
  @ApiPropertyOptional({ example: 1280 })
  width?: number;

  @ApiPropertyOptional({ example: 720 })
  height?: number;

  @ApiPropertyOptional({ example: 26, minimum: 0, maximum: 51 })
  crf?: number;

  @ApiPropertyOptional({ example: 'fast' })
  preset?: string;

  @ApiPropertyOptional({ enum: ['mp4', 'webm', 'avi'], default: 'mp4' })
  format?: 'mp4' | 'webm' | 'avi';
}

// ─────────────────────────────────────
// Clases de respuesta (para @ApiResponse)
// ─────────────────────────────────────

export class ImageResultDto {
  @ApiProperty({ example: './uploads/images/processed-1234567890.webp' })
  outputPath: string;

  @ApiProperty({ example: 'processed-1234567890.webp' })
  filename: string;

  @ApiProperty({ example: 204800, description: 'Tamaño en bytes' })
  size: number;

  @ApiProperty({ example: 800 })
  width: number;

  @ApiProperty({ example: 600 })
  height: number;

  @ApiProperty({ example: 'webp' })
  format: string;
}

export class VideoResultDto {
  @ApiProperty({ example: './uploads/videos/processed-1234567890.mp4' })
  outputPath: string;

  @ApiProperty({ example: 'processed-1234567890.mp4' })
  filename: string;

  @ApiProperty({ example: 10485760, description: 'Tamaño en bytes' })
  size: number;
}