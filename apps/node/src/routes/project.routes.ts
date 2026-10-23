import { Router } from 'express';
import { pool } from '../database/postgres';
import { ProjectController } from '../controllers/project.controller';
import { ProjectRepository } from '../repositories/project.repository';
import { ProjectService } from '../services/project.service';

const projectRepository = new ProjectRepository(pool);
const projectService = new ProjectService(projectRepository);
const projectController = new ProjectController(projectService);

export const projectRouter = Router();

projectRouter.post('/projects', projectController.create);
projectRouter.get('/projects', projectController.findAll);
projectRouter.get('/projects/:projectId', projectController.findById);
