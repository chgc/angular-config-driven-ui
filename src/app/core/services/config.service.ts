import { Injectable, inject, signal, DestroyRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DisplayConfig } from '../models/config.model';

@Injectable({ providedIn: 'root' })
export class ConfigService {
  private http = inject(HttpClient);
  private destroyRef = inject(DestroyRef);

  /** The live config, loaded once at startup */
  readonly #config = signal<DisplayConfig | null>(null);
  readonly config = this.#config.asReadonly();

  readonly #loading = signal(false);
  readonly loading = this.#loading.asReadonly();

  readonly #error = signal<string | null>(null);
  readonly error = this.#error.asReadonly();

  /** Fetch the display config from assets or an API endpoint */
  loadConfig(url = '/assets/configs/display-config.json'): void {
    this.#loading.set(true);
    this.#error.set(null);

    this.http.get<DisplayConfig>(url).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (cfg) => {
        this.#config.set(cfg);
        this.#loading.set(false);
      },
      error: (err) => {
        this.#error.set(`Failed to load config: ${err.message}`);
        this.#loading.set(false);
      },
    });
  }
}
