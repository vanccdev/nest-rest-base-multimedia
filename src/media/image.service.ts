import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import sharp from 'sharp';
import * as fs from 'fs-extra';
import * as path from 'path';
import { ProcessImageDto, ResizeImageDto, CompressImageDto } from './dto/media.dto';

export interface ImageResult {
  outputPath: string;
  filename: string;
  size: number;
  width: number;
  height: number;
  format: string;
}

@Injectable()
export class ImageService {
  private readonly logger = new Logger(ImageService.name);
  private readonly outputDir = './uploads/images';

  constructor() {
    fs.ensureDirSync(this.outputDir);
  }

  // Reescalar imagen
  async resize(inputPath: string, options: ResizeImageDto): Promise<ImageResult> {
    this.validateFile(inputPath);
    const filename = this.buildFilename('resized', inputPath);
    const outputPath = path.join(this.outputDir, filename);

    await sharp(inputPath)
      .resize({
        width: options.width,
        height: options.height,
        fit: options.fit ?? 'inside',
        withoutEnlargement: true,
      })
      .toFile(outputPath);

    return this.buildResult(outputPath, filename);
  }

  // Comprimir imagen
  async compress(inputPath: string, options: CompressImageDto): Promise<ImageResult> {
    this.validateFile(inputPath);
    const format = options.format ?? 'jpeg';
    const quality = options.quality ?? 75;
    const filename = this.buildFilename('compressed', inputPath, format);
    const outputPath = path.join(this.outputDir, filename);
    const pipeline = sharp(inputPath);

    switch (format) {
      case 'jpeg': pipeline.jpeg({ quality }); break;
      case 'png':  pipeline.png({ quality });  break;
      case 'webp': pipeline.webp({ quality }); break;
      case 'avif': pipeline.avif({ quality }); break;
      default: throw new BadRequestException(`Formato no soportado: ${format}`);
    }

    await pipeline.toFile(outputPath);
    return this.buildResult(outputPath, filename);
  }

  // Proceso completo: resize + comprimir + convertir formato
  async process(inputPath: string, options: ProcessImageDto): Promise<ImageResult> {
    this.validateFile(inputPath);
    const format = options.format ?? 'webp';
    const quality = options.quality ?? 80;
    const filename = this.buildFilename('processed', inputPath, format);
    const outputPath = path.join(this.outputDir, filename);
    const pipeline = sharp(inputPath);

    if (options.width || options.height) {
      pipeline.resize({
        width: options.width,
        height: options.height,
        fit: options.fit ?? 'inside',
        withoutEnlargement: true,
      });
    }

    switch (format) {
      case 'jpeg': pipeline.jpeg({ quality }); break;
      case 'png':  pipeline.png({ quality });  break;
      case 'webp': pipeline.webp({ quality }); break;
      case 'avif': pipeline.avif({ quality }); break;
    }

    await pipeline.toFile(outputPath);
    return this.buildResult(outputPath, filename);
  }

  // Procesar desde Buffer (multer en memoria)
  async processBuffer(
    buffer: Buffer,
    options: ProcessImageDto,
  ): Promise<{ buffer: Buffer; info: sharp.OutputInfo }> {
    const format = options.format ?? 'webp';
    const quality = options.quality ?? 80;
    const pipeline = sharp(buffer);

    if (options.width || options.height) {
      pipeline.resize({
        width: options.width,
        height: options.height,
        fit: options.fit ?? 'inside',
        withoutEnlargement: true,
      });
    }

    switch (format) {
      case 'jpeg': pipeline.jpeg({ quality }); break;
      case 'png':  pipeline.png({ quality });  break;
      case 'webp': pipeline.webp({ quality }); break;
      case 'avif': pipeline.avif({ quality }); break;
    }

    const { data, info } = await pipeline.toBuffer({ resolveWithObject: true });
    return { buffer: data, info };
  }

  // Metadata de la imagen
  async getMetadata(inputPath: string): Promise<sharp.Metadata> {
    return sharp(inputPath).metadata();
  }

  private validateFile(inputPath: string): void {
    if (!fs.existsSync(inputPath)) throw new BadRequestException(`Archivo no encontrado: ${inputPath}`);
  }

  private buildFilename(prefix: string, inputPath: string, ext?: string): string {
    return `${prefix}-${Date.now()}.${ext ?? path.extname(inputPath).replace('.', '') ?? 'jpg'}`;
  }

  private async buildResult(outputPath: string, filename: string): Promise<ImageResult> {
    const meta = await sharp(outputPath).metadata();
    const stats = await fs.stat(outputPath);
    return {
      outputPath, filename, size: stats.size,
      width: meta.width ?? 0, height: meta.height ?? 0, format: meta.format ?? 'unknown',
    };
  }
}