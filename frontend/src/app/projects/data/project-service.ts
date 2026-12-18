import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Project } from './project';

/** Sorts like the overview shows them: by name, ignoring case. */
function byName(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => a.name.localeCompare(b.name, 'de', { sensitivity: 'base' }));
}

/**
 * Holds all projects and talks to the backend about them. A project is a board in the API
 * (`/api/boards`); its columns, types and tickets are loaded by the board services.
 */
@Service()
export class ProjectService {
  private readonly http = inject(HttpClient);

  /** All projects, sorted by name. Updated locally after each change instead of reloading. */
  readonly projects = httpResource<Project[]>(() => '/api/boards', { defaultValue: [] });

  /**
   * Creates a project; the backend gives it default columns and ticket types. Rejects with the
   * HttpErrorResponse if the backend refuses.
   */
  async createProject(name: string): Promise<Project> {
    const created = await firstValueFrom(this.http.post<Project>('/api/boards', { name }));
    this.projects.update((projects) => byName([...projects, created]));
    return created;
  }

  /** Renames a project. Rejects with the HttpErrorResponse if the backend refuses. */
  async renameProject(projectId: number, name: string): Promise<Project> {
    const renamed = await firstValueFrom(
      this.http.patch<Project>(`/api/boards/${projectId}`, { name }),
    );
    this.projects.update((projects) =>
      byName(projects.map((project) => (project.id === projectId ? renamed : project))),
    );
    return renamed;
  }

  /** Deletes a project with all its tickets, columns, types and images. */
  async deleteProject(projectId: number): Promise<void> {
    try {
      await firstValueFrom(this.http.delete<void>(`/api/boards/${projectId}`));
    } catch (error) {
      // 404: deleted already, which is the state we wanted.
      if (!(error instanceof HttpErrorResponse && error.status === 404)) {
        throw error;
      }
    }
    this.projects.update((projects) => projects.filter((project) => project.id !== projectId));
  }
}
