import {
  Controller, Post, Get, Param, Body, UploadedFile,
  UseInterceptors, Res, HttpCode, HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { ImageService } from './image.service';
import { VideoService } from './video.service';
import {
  ProcessImageDto, CompressImageDto, ResizeImageDto,
  ProcessVideoDto, CompressVideoDto, ResizeVideoDto,
} from './dto/media.dto';

@Controller('media')
export class MediaController {
  constructor(
    private readonly imageService: ImageService,
    private readonly videoService: VideoService,
  ) {}

  // ──────────────────── IMÁGENES ────────────────────

  @Post('image/upload')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file'))
  async uploadAndProcess(
    @UploadedFile() file: Express.Multer.File,
    @Body() options: ProcessImageDto,
  ) {
    const result = await this.imageService.process(file.path, options);
    return { success: true, data: result };
  }

  @Post('image/resize')
  @UseInterceptors(FileInterceptor('file'))
  async resizeImage(
    @UploadedFile() file: Express.Multer.File,
    @Body() options: ResizeImageDto,
  ) {
    return this.imageService.resize(file.path, options);
  }

  @Post('image/compress')
  @UseInterceptors(FileInterceptor('file'))
  async compressImage(
    @UploadedFile() file: Express.Multer.File,
    @Body() options: CompressImageDto,
  ) {
    return this.imageService.compress(file.path, options);
  }

  @Get('image/metadata/:filename')
  async getImageMetadata(@Param('filename') filename: string) {
    return this.imageService.getMetadata(`./uploads/images/${filename}`);
  }

  // ──────────────────── VIDEOS ────────────────────

  @Post('video/upload')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file'))
  async uploadAndProcessVideo(
    @UploadedFile() file: Express.Multer.File,
    @Body() options: ProcessVideoDto,
  ) {
    const result = await this.videoService.process(file.path, options);
    return { success: true, data: result };
  }

  @Post('video/resize')
  @UseInterceptors(FileInterceptor('file'))
  async resizeVideo(
    @UploadedFile() file: Express.Multer.File,
    @Body() options: ResizeVideoDto,
  ) {
    return this.videoService.resize(file.path, options);
  }

  @Post('video/compress')
  @UseInterceptors(FileInterceptor('file'))
  async compressVideo(
    @UploadedFile() file: Express.Multer.File,
    @Body() options: CompressVideoDto,
  ) {
    return this.videoService.compress(file.path, options);
  }

  @Post('video/thumbnail')
  @UseInterceptors(FileInterceptor('file'))
  async extractThumbnail(
    @UploadedFile() file: Express.Multer.File,
    @Body() options: { timemarks?: string[]; count?: number },
  ) {
    const paths = await this.videoService.extractThumbnail(file.path, options);
    return { success: true, thumbnails: paths };
  }

  @Get('video/metadata/:filename')
  async getVideoMetadata(@Param('filename') filename: string) {
    return this.videoService.getMetadata(`./uploads/videos/${filename}`);
  }
}