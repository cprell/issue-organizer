import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Ticket } from '../../data/ticket';
import { TicketType } from '../../data/ticket-type';
import { TicketTypeService } from '../../data/ticket-type-service';
import { TicketCard } from './ticket-card';

const bug: TicketType = { id: 1, boardId: 1, name: 'Bug', color: 'RED' };
const crash: Ticket = {
  id: 30,
  columnId: 10,
  typeId: 1,
  title: 'Crash on start',
  summary: 'Game freezes on the title screen',
  content: 'Steps to reproduce',
  position: 0,
};

describe('TicketCard', () => {
  let fixture: ComponentFixture<TicketCard>;
  let element: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: TicketTypeService, useValue: { byId: signal(new Map([[1, bug]])) } }],
    });
    fixture = TestBed.createComponent(TicketCard);
    fixture.componentRef.setInput('ticket', crash);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('shows title, type and summary, but not the content', () => {
    expect(element.querySelector('h3')?.textContent?.trim()).toBe('Crash on start');
    expect(element.querySelector('app-type-label')?.textContent?.trim()).toBe('Bug');
    expect(element.textContent).toContain('Game freezes on the title screen');
    expect(element.textContent).not.toContain('Steps to reproduce');
  });

  it('shows no summary paragraph when the ticket has none', async () => {
    fixture.componentRef.setInput('ticket', { ...crash, summary: '' });
    await fixture.whenStable();

    expect(element.querySelector('p')).toBeNull();
  });

  it('is tinted in the color of its type', () => {
    expect(element.querySelector('article')?.className).toContain('border-l-type-red-mark');
  });

  it('is gray and without label while its type is unknown', async () => {
    fixture.componentRef.setInput('ticket', { ...crash, typeId: 99 });
    await fixture.whenStable();

    expect(element.querySelector('article')?.className).toContain('border-l-type-gray-mark');
    expect(element.querySelector('app-type-label')).toBeNull();
  });
});
