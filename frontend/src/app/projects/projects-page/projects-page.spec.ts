import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ToastService } from '../../toast/toast-service';
import { Project } from '../data/project';
import { ProjectService } from '../data/project-service';
import { ProjectsPage } from './projects-page';

/** All toast messages shown so far. */
function toastText(): string {
  return TestBed.inject(ToastService)
    .toasts()
    .map((toast) => toast.message)
    .join('\n');
}

/** Stands in for the httpResource of ProjectService. */
function fakeResource(projects: Project[], error?: Error) {
  return {
    value: signal(projects),
    error: signal(error),
    isLoading: signal(false),
    hasValue: () => !error,
    reload: vi.fn(),
  };
}

describe('ProjectsPage', () => {
  let fixture: ComponentFixture<ProjectsPage>;
  const createProject = vi.fn();

  async function render(projects = fakeResource([{ id: 1, name: 'Game Jam' }])) {
    createProject.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ProjectService, useValue: { projects, createProject } },
      ],
    });
    fixture = TestBed.createComponent(ProjectsPage);
    await fixture.whenStable();
  }

  function input(): HTMLInputElement {
    return fixture.nativeElement.querySelector('#new-project-name');
  }

  async function submit(name: string) {
    input().value = name;
    input().dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('form button[type=submit]').click();
    await fixture.whenStable();
  }

  it('shows each project as a card linking to its board', async () => {
    await render(
      fakeResource([
        { id: 1, name: 'Game Jam' },
        { id: 2, name: 'Prototype' },
      ]),
    );

    const links: HTMLAnchorElement[] = [...fixture.nativeElement.querySelectorAll('h2 a')];
    expect(links.map((link) => link.textContent?.trim())).toEqual(['Game Jam', 'Prototype']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/projects/1', '/projects/2']);
  });

  it('invites to create the first project when there is none', async () => {
    await render(fakeResource([]));

    expect(fixture.nativeElement.textContent).toContain('Noch keine Projekte.');
  });

  it('shows an alert with a retry button when loading fails', async () => {
    const projects = fakeResource([], new Error('offline'));
    await render(projects);

    const alert: HTMLElement = fixture.nativeElement.querySelector('[role=alert]');
    expect(alert.textContent).toContain('Die Projekte konnten nicht geladen werden.');
    alert.querySelector('button')?.click();
    expect(projects.reload).toHaveBeenCalled();
  });

  it('creates a project with the trimmed name and clears the field', async () => {
    await render();
    createProject.mockResolvedValue({ id: 2, name: 'Prototype' });

    await submit('  Prototype ');

    expect(createProject).toHaveBeenCalledWith('Prototype');
    expect(input().value).toBe('');
  });

  it('does not send a blank name', async () => {
    await render();

    await submit('   ');

    expect(createProject).not.toHaveBeenCalled();
    expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('shows a toast when the name is taken', async () => {
    await render();
    createProject.mockRejectedValue(new HttpErrorResponse({ status: 409 }));

    await submit('Game Jam');

    expect(toastText()).toBe('Ein Projekt mit diesem Namen gibt es schon.');
    expect(input().value).toBe('Game Jam');
  });
});
