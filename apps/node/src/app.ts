import express from 'express';
import { healthRouter } from './routes/health.routes';
import { projectRouter } from './routes/project.routes';
import { errorMiddleware } from './middleware/error.middleware';

export const app = express();

app.use(express.json());
app.use('/api/v1', healthRouter);
app.use('/api/v1', projectRouter);
app.use(errorMiddleware);
