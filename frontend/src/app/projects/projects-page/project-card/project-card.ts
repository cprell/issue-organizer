import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { FormField, FormRoot, form } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../../toast/toast-service';
import { Project } from '../../data/project';
import { ProjectNameModel, projectErrorMessage, projectNameSchema } from '../../data/project-name';
import { ProjectService } from '../../data/project-service';

type Mode = 'buttons' | 'renaming' | 'confirmingDelete';

/**
 * One project on the overview: its name as a link to the board, and buttons to rename it in
 * place or to delete it after a question.
 */
@Component({
  selector: 'app-project-card',
  imports: [FormField, FormRoot, RouterLink],
  templateUrl: './project-card.html',
})
export class ProjectCard {
  private readonly service = inject(ProjectService);
  private readonly toast = inject(ToastService);
  private readonly injector = inject(Injector);

  readonly project = input.required<Project>();

  protected readonly mode = signal<Mode>('buttons');
  protected readonly deleting = signal(false);

  protected readonly inputId = computed(() => `project-${this.project().id}-name`);
  protected readonly errorId = computed(() => `project-${this.project().id}-error`);
  protected readonly questionId = computed(() => `project-${this.project().id}-confirm`);

  // Starts with the current name each time the form opens (see startRenaming).
  private readonly model = linkedSignal<ProjectNameModel>(() => ({ name: this.project().name }));

  protected readonly renameForm = form(this.model, projectNameSchema, {
    submission: {
      action: async (fields) => {
        const name = fields.name().value().trim();
        if (name !== this.project().name) {
          try {
            await this.service.renameProject(this.project().id, name);
          } catch (error) {
            this.toast.error(
              projectErrorMessage(error, 'Das Projekt konnte nicht umbenannt werden.'),
            );
            return undefined;
          }
        }
        this.mode.set('buttons');
        return undefined;
      },
    },
  });

  protected readonly showError = computed(
    () => this.renameForm.name().touched() && this.renameForm.name().invalid(),
  );

  protected readonly errorMessage = computed(() => this.renameForm.name().errors()[0]?.message);

  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');
  private readonly keepButton = viewChild<ElementRef<HTMLButtonElement>>('keepButton');

  protected startRenaming(): void {
    this.model.set({ name: this.project().name });
    this.renameForm().reset();
    this.mode.set('renaming');
    // The field exists after the next render.
    afterNextRender(
      () => {
        this.nameInput()?.nativeElement.focus();
        this.nameInput()?.nativeElement.select();
      },
      { injector: this.injector },
    );
  }

  protected askToDelete(): void {
    this.mode.set('confirmingDelete');
    // Focus the harmless choice first, so a stray Enter does not delete.
    afterNextRender(() => this.keepButton()?.nativeElement.focus(), { injector: this.injector });
  }

  /** Not while the delete is running, so a failure can still be shown here. */
  protected backToButtons(): void {
    if (!this.deleting()) {
      this.mode.set('buttons');
    }
  }

  protected async confirmDelete(): Promise<void> {
    this.deleting.set(true);
    try {
      // On success the project leaves the list, and this card with it.
      await this.service.deleteProject(this.project().id);
    } catch (error) {
      this.toast.error(projectErrorMessage(error, 'Das Projekt konnte nicht gelöscht werden.'));
      this.deleting.set(false);
      this.mode.set('buttons');
    }
  }
}
