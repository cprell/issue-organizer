import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { BoardService } from './board-service';

/** An uploaded image as the backend returns it (ImageResponse). */
export interface UploadedImage {
  id: number;
  /** Relative URL to put into the Markdown, e.g. `/api/images/7`. */
  url: string;
}

/** Uploads images (screenshots) for the Markdown content of tickets. */
@Service()
export class ImageService {
  private readonly http = inject(HttpClient);
  private readonly board = inject(BoardService);

  /**
   * Sends the file as a multipart form with the field `file`. HttpClient sets the content type
   * with the multipart boundary itself when the body is FormData. Rejects with the
   * HttpErrorResponse on failure (400 not an image, 413 larger than 10 MB).
   */
  upload(file: File): Promise<UploadedImage> {
    const form = new FormData();
    form.append('file', file);
    return firstValueFrom(
      this.http.post<UploadedImage>(`/api/boards/${this.board.boardId()}/images`, form),
    );
  }
}
