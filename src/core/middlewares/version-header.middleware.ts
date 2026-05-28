import { Injectable, NestMiddleware } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response, NextFunction } from 'express';
import { AllConfigType } from 'src/config/config.type';
import { version as pkgVersion } from '../../../package.json';
import { HEADER_BACKEND_VERSION } from 'src/common/constants/app.constant';

@Injectable()
export class VersionHeaderMiddleware implements NestMiddleware {
  constructor(private readonly configService: ConfigService<AllConfigType>) {}

  use(_req: Request, res: Response, next: NextFunction): void {
    const version =
      this.configService.get('app.version', { infer: true }) || pkgVersion;
    res.setHeader(HEADER_BACKEND_VERSION, version);
    next();
  }
}
