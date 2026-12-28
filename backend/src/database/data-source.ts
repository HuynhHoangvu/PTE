import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import { join } from 'path';
import { databaseOptions } from './typeorm.options';

dotenv.config({ path: join(__dirname, '../../.env') });

/** For the TypeORM command line: npm run migration:run */
export const AppDataSource = new DataSource({ ...databaseOptions(), migrationsRun: false });
