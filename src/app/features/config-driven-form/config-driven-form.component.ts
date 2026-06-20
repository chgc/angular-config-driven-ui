import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConfigService } from '../../core/services/config.service';
import { ApiService } from '../../core/services/api.service';
import { SectionConfig } from '../../core/models/config.model';
import { DynamicFormComponent } from '../../shared/dynamic-form/dynamic-form.component';

@Component({
  selector: 'app-config-driven-form',
  standalone: true,
  imports: [CommonModule, DynamicFormComponent],
  templateUrl: './config-driven-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigDrivenFormComponent implements OnInit {
  protected configService = inject(ConfigService);
  private api = inject(ApiService);

  readonly config = this.configService.config;
  readonly loading = this.configService.loading;
  readonly error = this.configService.error;

  /** Holds submitted / loaded data per section key */
  readonly sectionData = signal<Record<string, unknown>>({});

  /** Success/error messages for user feedback */
  readonly feedback = signal<{ type: 'success' | 'error'; message: string } | null>(null);

  ngOnInit(): void {
    this.configService.loadConfig();
  }

  /** Get form sections from config */
  get formSections(): SectionConfig[] {
    const cfg = this.config();
    return cfg?.sections.filter((s) => s.type === 'form') ?? [];
  }

  /** Handle form submission — POST to the configured API */
  onFormSubmit(section: SectionConfig, data: Record<string, unknown>): void {
    this.feedback.set(null);

    if (section.api?.save) {
      this.api.create(section.api.save, data).subscribe({
        next: (result) => {
          this.sectionData.set({ ...this.sectionData(), [section.title]: result });
          this.feedback.set({ type: 'success', message: `${section.title} saved successfully!` });
        },
        error: (err) => {
          this.feedback.set({ type: 'error', message: `Failed to save: ${err.message}` });
        },
      });
    } else {
      // No API configured — just show the data locally
      this.sectionData.set({ ...this.sectionData(), [section.title]: data });
      this.feedback.set({ type: 'success', message: `${section.title} data captured (no API configured).` });
    }
  }

  clearFeedback(): void {
    this.feedback.set(null);
  }
}
