import dotenv from 'dotenv';

dotenv.config();

function getPort(value: string | undefined): number {
  const port = Number(value ?? 3000);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid TCP port');
  }

  return port;
}

function getRequiredValue(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required`);
  }

  return value;
}

function getPostgresPort(value: string | undefined): number {
  const port = Number(value ?? 5432);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('POSTGRES_PORT must be a valid TCP port');
  }

  return port;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  host: process.env.HOST ?? '127.0.0.1',
  port: getPort(process.env.PORT),
  postgres: {
    host: getRequiredValue('POSTGRES_HOST'),
    port: getPostgresPort(process.env.POSTGRES_PORT),
    database: getRequiredValue('POSTGRES_DB'),
    user: getRequiredValue('POSTGRES_USER'),
    password: getRequiredValue('POSTGRES_PASSWORD'),
  },
};
