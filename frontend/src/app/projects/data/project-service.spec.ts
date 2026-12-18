import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Project } from './project';
import { ProjectService } from './project-service';

const alpha: Project = { id: 1, name: 'Alpha' };
const zeta: Project = { id: 2, name: 'Zeta' };

describe('ProjectService', () => {
  let service: ProjectService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProjectService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function loadProjects(projects: Project[]) {
    TestBed.tick(); // lets the resource send its request
    http.expectOne('/api/boards').flush(projects);
    await TestBed.inject(ApplicationRef).whenStable();
  }

  it('loads all projects', async () => {
    await loadProjects([alpha, zeta]);

    expect(service.projects.value()).toEqual([alpha, zeta]);
  });

  it('posts a new project and sorts it into the list by name', async () => {
    await loadProjects([alpha, zeta]);

    const created = service.createProject('beta');
    const request = http.expectOne({ method: 'POST', url: '/api/boards' });
    expect(request.request.body).toEqual({ name: 'beta' });
    request.flush({ id: 3, name: 'beta' });

    expect(await created).toEqual({ id: 3, name: 'beta' });
    expect(service.projects.value().map((project) => project.name)).toEqual([
      'Alpha',
      'beta',
      'Zeta',
    ]);
  });

  it('renames a project and sorts the list again', async () => {
    await loadProjects([alpha, zeta]);

    const renamed = service.renameProject(1, 'Zulu');
    const request = http.expectOne({ method: 'PATCH', url: '/api/boards/1' });
    expect(request.request.body).toEqual({ name: 'Zulu' });
    request.flush({ id: 1, name: 'Zulu' });
    await renamed;

    expect(service.projects.value()).toEqual([zeta, { id: 1, name: 'Zulu' }]);
  });

  it('keeps the list when the backend refuses a rename', async () => {
    await loadProjects([alpha, zeta]);

    const renamed = service.renameProject(1, 'Zeta');
    http.expectOne('/api/boards/1').flush(null, { status: 409, statusText: 'Conflict' });

    await expect(renamed).rejects.toMatchObject({ status: 409 });
    expect(service.projects.value()).toEqual([alpha, zeta]);
  });

  it('deletes a project and removes it from the list', async () => {
    await loadProjects([alpha, zeta]);

    const deleted = service.deleteProject(1);
    http
      .expectOne({ method: 'DELETE', url: '/api/boards/1' })
      .flush(null, { status: 204, statusText: 'No Content' });
    await deleted;

    expect(service.projects.value()).toEqual([zeta]);
  });

  it('treats a project deleted already as deleted', async () => {
    await loadProjects([alpha, zeta]);

    const deleted = service.deleteProject(1);
    http.expectOne('/api/boards/1').flush(null, { status: 404, statusText: 'Not Found' });
    await deleted;

    expect(service.projects.value()).toEqual([zeta]);
  });

  it('keeps the project when deleting fails', async () => {
    await loadProjects([alpha, zeta]);

    const deleted = service.deleteProject(1);
    http.expectOne('/api/boards/1').flush(null, { status: 500, statusText: 'Server Error' });

    await expect(deleted).rejects.toMatchObject({ status: 500 });
    expect(service.projects.value()).toEqual([alpha, zeta]);
  });
});
