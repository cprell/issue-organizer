import { Component, computed, inject, signal } from '@angular/core';
import { FormField, FormRoot, form } from '@angular/forms/signals';
import { ThemeToggle } from '../../theme/theme-toggle/theme-toggle';
import { ToastService } from '../../toast/toast-service';
import { ProjectNameModel, projectErrorMessage, projectNameSchema } from '../data/project-name';
import { ProjectService } from '../data/project-service';
import { ProjectCard } from './project-card/project-card';

/** The start page (route `/projects`): all projects as cards and a form for a new one. */
@Component({
  selector: 'app-projects-page',
  imports: [FormField, FormRoot, ProjectCard, ThemeToggle],
  templateUrl: './projects-page.html',
})
export class ProjectsPage {
  private readonly service = inject(ProjectService);
  private readonly toast = inject(ToastService);

  protected readonly projects = this.service.projects;

  private readonly model = signal<ProjectNameModel>({ name: '' });

  protected readonly createForm = form(this.model, projectNameSchema, {
    submission: {
      // A refusal of the server is no input error, so it goes to a toast, not to the field.
      action: async (fields) => {
        try {
          await this.service.createProject(fields.name().value().trim());
          this.model.set({ name: '' });
          fields().reset();
        } catch (error) {
          this.toast.error(projectErrorMessage(error, 'Das Projekt konnte nicht angelegt werden.'));
        }
        return undefined;
      },
    },
  });

  protected readonly showError = computed(
    () => this.createForm.name().touched() && this.createForm.name().invalid(),
  );

  protected readonly errorMessage = computed(() => this.createForm.name().errors()[0]?.message);
}
