import { Pool } from 'pg';
import { Project } from '../models/project';

interface ProjectRow {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

function mapProject(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const projectColumns = `
  id,
  name,
  created_at AS "createdAt",
  updated_at AS "updatedAt"
`;

export class ProjectRepository {
  constructor(private readonly database: Pool) {}

  async create(name: string): Promise<Project> {
    const result = await this.database.query<ProjectRow>(
      `INSERT INTO projects (name) VALUES ($1) RETURNING ${projectColumns}`,
      [name],
    );

    return mapProject(result.rows[0]);
  }

  async findAll(): Promise<Project[]> {
    const result = await this.database.query<ProjectRow>(
      `SELECT ${projectColumns} FROM projects ORDER BY created_at ASC`,
    );

    return result.rows.map(mapProject);
  }

  async findById(id: string): Promise<Project | null> {
    const result = await this.database.query<ProjectRow>(
      `SELECT ${projectColumns} FROM projects WHERE id = $1`,
      [id],
    );

    return result.rows[0] ? mapProject(result.rows[0]) : null;
  }
}
