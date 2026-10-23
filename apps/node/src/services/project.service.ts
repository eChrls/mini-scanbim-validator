import { ProjectRepository } from '../repositories/project.repository';
import { CreateProjectInput } from '../schemas/project.schema';

export class ProjectService {
  constructor(private readonly projectRepository: ProjectRepository) {}

  create(input: CreateProjectInput) {
    return this.projectRepository.create(input.name);
  }

  findAll() {
    return this.projectRepository.findAll();
  }

  findById(id: string) {
    return this.projectRepository.findById(id);
  }
}
