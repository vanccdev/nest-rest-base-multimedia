import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import ffmpeg from 'fluent-ffmpeg';
import * as fs from 'fs-extra';
import * as path from 'path';
import { ProcessVideoDto, ResizeVideoDto, CompressVideoDto } from './dto/media.dto';

export interface VideoResult {
  outputPath: string;
  filename: string;
  size: number;
}

export interface VideoMetadata {
  duration: number;
  width: number;
  height: number;
  codec: string;
  bitrate: number;
  fps: number;
}

@Injectable()
export class VideoService {
  private readonly logger = new Logger(VideoService.name);
  private readonly outputDir = './uploads/videos';
  private readonly thumbDir  = './uploads/thumbnails';

  constructor() {
    fs.ensureDirSync(this.outputDir);
    fs.ensureDirSync(this.thumbDir);
  }

  // Reescalar video
  async resize(inputPath: string, options: ResizeVideoDto): Promise<VideoResult> {
    this.validateFile(inputPath);
    const filename = this.buildFilename('resized', inputPath);
    const outputPath = path.join(this.outputDir, filename);
    const size = options.width && options.height
      ? `${options.width}x${options.height}`
      : options.width ? `${options.width}x?` : `?x${options.height}`;

    await this.runFFmpeg((cmd) =>
      cmd.input(inputPath).size(size).outputOptions(['-c:a copy']).save(outputPath),
    );
    return this.buildResult(outputPath, filename);
  }

  // Comprimir video
  async compress(inputPath: string, options: CompressVideoDto): Promise<VideoResult> {
    this.validateFile(inputPath);
    const crf    = options.crf    ?? 26;
    const preset = options.preset ?? 'fast';
    const filename = this.buildFilename('compressed', inputPath, 'mp4');
    const outputPath = path.join(this.outputDir, filename);

    await this.runFFmpeg((cmd) =>
      cmd.input(inputPath)
        .videoCodec('libx264')
        .outputOptions([`-crf ${crf}`, `-preset ${preset}`, '-c:a aac'])
        .toFormat('mp4')
        .save(outputPath),
    );
    return this.buildResult(outputPath, filename);
  }

  // Proceso completo: resize + comprimir + convertir formato
  async process(inputPath: string, options: ProcessVideoDto): Promise<VideoResult> {
    this.validateFile(inputPath);
    const crf    = options.crf    ?? 26;
    const preset = options.preset ?? 'fast';
    const format = options.format ?? 'mp4';
    const filename = this.buildFilename('processed', inputPath, format);
    const outputPath = path.join(this.outputDir, filename);

    await this.runFFmpeg((cmd) => {
      cmd.input(inputPath).videoCodec('libx264')
        .outputOptions([`-crf ${crf}`, `-preset ${preset}`, '-c:a aac']);
      if (options.width || options.height) {
        const size = options.width && options.height
          ? `${options.width}x${options.height}`
          : options.width ? `${options.width}x?` : `?x${options.height}`;
        cmd.size(size);
      }
      return cmd.toFormat(format).save(outputPath);
    });
    return this.buildResult(outputPath, filename);
  }

  // Extraer thumbnail
  async extractThumbnail(
    inputPath: string,
    options: { timemarks?: string[]; count?: number } = {},
  ): Promise<string[]> {
    this.validateFile(inputPath);
    const thumbFilename = `thumb-${Date.now()}-%i.png`;

    await new Promise<void>((resolve, reject) => {
      ffmpeg(inputPath)
        .screenshots({
          timemarks: options.timemarks ?? ['10%'],
          count: options.count ?? 1,
          folder: this.thumbDir,
          filename: thumbFilename,
          size: '1280x720',
        })
        .on('end', () => resolve())
        .on('error', (err: Error) => reject(err));
    });

    const prefix = thumbFilename.replace('-%i.png', '');
    const files = await fs.readdir(this.thumbDir);
    return files.filter((f) => f.startsWith(prefix)).map((f) => path.join(this.thumbDir, f));
  }

  // Metadata del video
  async getMetadata(inputPath: string): Promise<VideoMetadata> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(inputPath, (err, data) => {
        if (err) return reject(err);
        const video = data.streams.find((s) => s.codec_type === 'video');
        const [num, den] = (video?.r_frame_rate ?? '0/1').split('/').map(Number);
        resolve({
          duration: data.format.duration ?? 0,
          width: video?.width ?? 0,
          height: video?.height ?? 0,
          codec: video?.codec_name ?? 'unknown',
          bitrate: Number(data.format.bit_rate ?? 0),
          fps: den ? num / den : 0,
        });
      });
    });
  }

  private validateFile(inputPath: string): void {
    if (!fs.existsSync(inputPath)) throw new BadRequestException(`Archivo no encontrado: ${inputPath}`);
  }

  private buildFilename(prefix: string, inputPath: string, ext?: string): string {
    return `${prefix}-${Date.now()}.${ext ?? path.extname(inputPath).replace('.', '') ?? 'mp4'}`;
  }

  private async buildResult(outputPath: string, filename: string): Promise<VideoResult> {
    const stats = await fs.stat(outputPath);
    return { outputPath, filename, size: stats.size };
  }

  private runFFmpeg(configureFn: (cmd: ffmpeg.FfmpegCommand) => ffmpeg.FfmpegCommand): Promise<void> {
    return new Promise((resolve, reject) => {
      const cmd = ffmpeg();
      configureFn(cmd)
        .on('start', (cl) => this.logger.debug(`FFmpeg: ${cl}`))
        .on('progress', (p) => this.logger.verbose(`Progreso: ${p.percent?.toFixed(1)}%`))
        .on('end', () => resolve())
        .on('error', (err) => {
          this.logger.error('Error FFmpeg:', err.message);
          reject(new BadRequestException(`Error procesando video: ${err.message}`));
        });
    });
  }
}