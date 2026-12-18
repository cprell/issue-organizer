import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ToastService } from '../../../toast/toast-service';
import { ProjectService } from '../../data/project-service';
import { ProjectCard } from './project-card';

/** All toast messages shown so far. */
function toastText(): string {
  return TestBed.inject(ToastService)
    .toasts()
    .map((toast) => toast.message)
    .join('\n');
}

describe('ProjectCard', () => {
  let fixture: ComponentFixture<ProjectCard>;
  // A stand-in for ProjectService: the card is tested without HTTP.
  const renameProject = vi.fn();
  const deleteProject = vi.fn();

  beforeEach(async () => {
    renameProject.mockReset();
    deleteProject.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ProjectService, useValue: { renameProject, deleteProject } },
      ],
    });
    fixture = TestBed.createComponent(ProjectCard);
    fixture.componentRef.setInput('project', { id: 4, name: 'Game Jam' });
    await fixture.whenStable();
  });

  function button(label: string): HTMLButtonElement {
    const buttons: HTMLButtonElement[] = [...fixture.nativeElement.querySelectorAll('button')];
    const found = buttons.find(
      (b) => b.getAttribute('aria-label') === label || b.textContent?.trim() === label,
    );
    if (!found) {
      throw new Error(`No button "${label}"`);
    }
    return found;
  }

  function nameInput(): HTMLInputElement | null {
    return fixture.nativeElement.querySelector('input');
  }

  async function click(label: string) {
    button(label).click();
    await fixture.whenStable();
  }

  it('links the name to the board of the project', () => {
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('h2 a');
    expect(link.textContent?.trim()).toBe('Game Jam');
    expect(link.getAttribute('href')).toBe('/projects/4');
  });

  describe('renaming', () => {
    beforeEach(async () => {
      await click('Projekt Game Jam umbenennen');
    });

    async function save(name: string) {
      nameInput()!.value = name;
      nameInput()!.dispatchEvent(new Event('input'));
      await click('Speichern');
    }

    it('starts with the current name', () => {
      expect(nameInput()?.value).toBe('Game Jam');
    });

    it('saves the trimmed name and closes the form', async () => {
      renameProject.mockResolvedValue({ id: 4, name: 'Prototype' });

      await save(' Prototype ');

      expect(renameProject).toHaveBeenCalledWith(4, 'Prototype');
      expect(nameInput()).toBeNull();
    });

    it('closes without a request when the name is unchanged', async () => {
      await save('Game Jam');

      expect(renameProject).not.toHaveBeenCalled();
      expect(nameInput()).toBeNull();
    });

    it('keeps the form open and shows a toast when the name is taken', async () => {
      renameProject.mockRejectedValue(new HttpErrorResponse({ status: 409 }));

      await save('Prototype');

      expect(toastText()).toBe('Ein Projekt mit diesem Namen gibt es schon.');
      expect(nameInput()?.value).toBe('Prototype');
    });

    it('closes on Abbrechen', async () => {
      await click('Abbrechen');

      expect(nameInput()).toBeNull();
    });
  });

  describe('deleting', () => {
    beforeEach(async () => {
      await click('Projekt Game Jam löschen');
    });

    it('asks first and names what goes with the project', () => {
      expect(fixture.nativeElement.textContent).toContain(
        'Projekt „Game Jam“ mit allen Spalten, Tickets und Bildern wirklich löschen?',
      );
      expect(deleteProject).not.toHaveBeenCalled();
    });

    it('deletes on confirmation', async () => {
      deleteProject.mockResolvedValue(undefined);

      await click('Löschen');

      expect(deleteProject).toHaveBeenCalledWith(4);
    });

    it('goes back to the buttons on Abbrechen', async () => {
      await click('Abbrechen');

      expect(deleteProject).not.toHaveBeenCalled();
      expect(button('Projekt Game Jam löschen')).toBeTruthy();
    });

    it('shows a toast when deleting fails', async () => {
      deleteProject.mockRejectedValue(new HttpErrorResponse({ status: 500 }));

      await click('Löschen');

      expect(toastText()).toBe('Der Server ist nicht erreichbar. Läuft das Backend?');
      expect(button('Projekt Game Jam löschen')).toBeTruthy();
    });
  });
});
