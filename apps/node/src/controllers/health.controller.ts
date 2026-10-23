import { Request, Response } from 'express';
import { checkDatabaseConnection } from '../database/postgres';

export async function getHealth(_request: Request, response: Response): Promise<void> {
  const databaseIsAvailable = await checkDatabaseConnection();

  if (!databaseIsAvailable) {
    response.status(503).json({
      status: 'degraded',
      services: {
        node: 'ok',
        postgres: 'unavailable',
      },
    });
    return;
  }

  response.json({
    status: 'ok',
    services: {
      node: 'ok',
      postgres: 'ok',
    },
  });
}
