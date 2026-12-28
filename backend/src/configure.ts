import { INestApplication, ValidationPipe } from '@nestjs/common';

/** Settings shared by the server and the API tests. */
export function configure<T extends INestApplication>(app: T): T {
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.setGlobalPrefix('api');
  return app;
}
