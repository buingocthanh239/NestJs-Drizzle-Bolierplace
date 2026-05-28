import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AllConfigType } from '../config.type';
import { ConfigService } from '@nestjs/config';

const SWAGGER_PATH = 'docs';

export function configSwagger(app: INestApplication) {
  const configService = app.get(ConfigService<AllConfigType>);
  const appConfig = configService.getOrThrow('app', { infer: true });

  if (appConfig.nodeEnv === 'production') {
    return;
  }

  const options = new DocumentBuilder()
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' })
    .setTitle('Base API NestJS')
    .setDescription('API description')
    .setContact('ThanhBn', '', 'thanhbn@ikameglobal.com')
    .setVersion('0.1')
    .addServer(`https://dev.begamob.com/project/${appConfig.name}`)
    .addServer(`http://localhost:${appConfig.port}`)
    .build();

  const document = SwaggerModule.createDocument(app, options);

  for (const pathItem of Object.values(document.paths)) {
    for (const operation of Object.values(pathItem) as any[]) {
      if (Array.isArray(operation?.parameters)) {
        operation.parameters = operation.parameters.filter(
          (p: any) =>
            !(p.in === 'header' && p.name?.toLowerCase() === 'authorization'),
        );
      }
    }
  }

  SwaggerModule.setup(SWAGGER_PATH, app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
    jsonDocumentUrl: `${SWAGGER_PATH}/json`,
  });
}
