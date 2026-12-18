import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BoardService } from './board-service';
import { ImageService } from './image-service';

describe('ImageService', () => {
  let service: ImageService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        // Only the board id is needed; the real service would also load the columns.
        { provide: BoardService, useValue: { boardId: signal(1) } },
      ],
    });
    service = TestBed.inject(ImageService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const screenshot = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'shot.png', {
    type: 'image/png',
  });

  it('posts the file as the form field "file" and returns its URL', async () => {
    const uploaded = service.upload(screenshot);

    const request = http.expectOne({ method: 'POST', url: '/api/boards/1/images' });
    expect(request.request.body).toBeInstanceOf(FormData);
    expect((request.request.body as FormData).get('file')).toBe(screenshot);
    request.flush({ id: 7, url: '/api/images/7' });

    await expect(uploaded).resolves.toEqual({ id: 7, url: '/api/images/7' });
  });

  it('rejects with the HTTP error, e.g. for a file that is too large', async () => {
    const uploaded = service.upload(screenshot);

    http
      .expectOne('/api/boards/1/images')
      .flush(null, { status: 413, statusText: 'Content Too Large' });

    await expect(uploaded).rejects.toBeInstanceOf(HttpErrorResponse);
    await expect(uploaded).rejects.toMatchObject({ status: 413 });
  });
});
