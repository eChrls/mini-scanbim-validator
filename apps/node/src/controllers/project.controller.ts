import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/app-error';
import { ProjectService } from '../services/project.service';
import { createProjectSchema, projectIdSchema } from '../schemas/project.schema';

export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  create = async (request: Request, response: Response, _next: NextFunction): Promise<void> => {
    const input = createProjectSchema.parse(request.body);
    const project = await this.projectService.create(input);
    response.status(201).json({ data: project });
  };

  findAll = async (_request: Request, response: Response, _next: NextFunction): Promise<void> => {
    const projects = await this.projectService.findAll();
    response.json({ data: projects });
  };

  findById = async (request: Request, response: Response, _next: NextFunction): Promise<void> => {
    const { projectId } = projectIdSchema.parse(request.params);
    const project = await this.projectService.findById(projectId);

    if (!project) {
      throw new AppError('NOT_FOUND', 404, 'Project not found');
    }

    response.json({ data: project });
  };
}
