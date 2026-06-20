import type { HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

/**
 * Global HTTP error interceptor.
 * Logs errors and re-throws them for per-call handling.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    catchError((err) => {
      const status = err.status ?? 0;
      const message = err.message ?? 'Unknown error';

      if (status === 0) {
        console.error(`[HTTP] Network error: ${message}`);
      } else {
        console.error(`[HTTP] Error ${status}: ${message}`);
      }

      return throwError(() => err);
    }),
  );
};
