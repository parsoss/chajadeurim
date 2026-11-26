import { Controller, Get, Param } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { UploadsService } from './uploads.service.js';

@Public()
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}

  @Get(':filename')
  async image(@Param('filename') filename: string) {
    return this.uploads.open(filename);
  }
}
