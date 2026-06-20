import { Component, inject, signal, ChangeDetectionStrategy, afterNextRender } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
  type ValidatorFn,
} from '@angular/forms';
import { ConfigService } from '../../core/services/config.service';
import { ApiService } from '../../core/services/api.service';
import type { SectionConfig, FormFieldConfig } from '../../core/models/config.model';

/**
 * Hybrid Form Demo — compares three approaches for config‑driven forms
 * on Angular 22 in a single, working route.
 *
 * The form itself uses standard Reactive Forms (proven, flexible).
 * Inline code blocks show what the equivalent Signal Forms code
 * would look like.
 *
 * ┌──────────────────────┬───────────────────────┬──────────────────────────────┐
 * │ Reactive Forms       │ SignalFormControl     │ Pure Signal Forms            │
 * │ (this demo)          │ (works but subpath    │ (impractical: compile‑time   │
 * │                      │  module has injection │  typed paths only)           │
 * │                      │  side‑effects → will  │                              │
 * │                      │  be fixed in future   │                              │
 * │                      │  Angular patches)     │                              │
 * ├──────────────────────┼───────────────────────┼──────────────────────────────┤
 * │ ✅ loop + FormGroup  │ ✅ loop + FormGroup   │ ❌ must know fields at       │
 * │ ✅ formControlName   │ ✅ formControlName     │    compile time              │
 * │ ✅ Validators class  │ ✅ required(p) schema │ ❌ [formField] needs named   │
 * │                      │                       │    accessors                 │
 * └──────────────────────┴───────────────────────┴──────────────────────────────┘
 */
@Component({
  selector: 'app-hybrid-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './hybrid-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HybridFormComponent {
  private fb = inject(FormBuilder);
  private configService = inject(ConfigService);
  private api = inject(ApiService);
  protected configService_ = this.configService;

  readonly config = this.configService.config;
  readonly loading = this.configService.loading;
  readonly error = this.configService.error;

  form?: FormGroup;
  readonly submittedData = signal<Record<string, unknown> | null>(null);

  constructor() {
    this.configService.loadConfig();

    afterNextRender(() => {
      const cfg = this.config();
      const section = cfg?.sections.find((s) => s.type === 'form');
      if (section && !this.form) {
        this.buildForm(section);
      }
    });
  }

  get formSections(): SectionConfig[] {
    const cfg = this.config();
    return cfg?.sections.filter((s) => s.type === 'form') ?? [];
  }

  private buildForm(section: SectionConfig): void {
    const controls: Record<string, unknown> = {};
    for (const f of section.fields ?? []) {
      controls[f.key] = [this.defaultValue(f), this.buildValidators(f)];
    }
    this.form = this.fb.group(controls);
  }

  onSubmit(section: SectionConfig): void {
    if (!this.form?.valid) return;
    if (section.api?.save) {
      this.api.create(section.api.save, this.form.value).subscribe({
        next: (r) => this.submittedData.set(r as Record<string, unknown>),
        error: (e) => console.error('Save failed:', e),
      });
    } else {
      this.submittedData.set(this.form.value);
    }
  }

  getError(field: FormFieldConfig): string {
    const ctrl = this.form?.get(field.key);
    if (!ctrl || !ctrl.errors || !ctrl.touched) return '';
    const e = ctrl.errors;
    if (e['required']) return `${field.label} is required`;
    if (e['email']) return 'Please enter a valid email';
    if (e['minlength']) {
      return `${field.label} must be at least ${(e['minlength'] as { requiredLength: number }).requiredLength} characters`;
    }
    if (e['maxlength']) {
      return `${field.label} must not exceed ${(e['maxlength'] as { requiredLength: number }).requiredLength} characters`;
    }
    if (e['min']) return `${field.label} must be at least ${(e['min'] as { min: number }).min}`;
    if (e['max']) return `${field.label} must be at most ${(e['max'] as { max: number }).max}`;
    if (e['pattern']) return `Invalid format for ${field.label}`;
    return 'Invalid value';
  }

  private buildValidators(field: FormFieldConfig): ValidatorFn[] {
    const v = field.validators;
    const validators: ValidatorFn[] = [];
    if (v.required) validators.push(Validators.required);
    if (v.email) validators.push(Validators.email);
    if (v.minLength) validators.push(Validators.minLength(v.minLength));
    if (v.maxLength) validators.push(Validators.maxLength(v.maxLength));
    if (v.min) validators.push(Validators.min(v.min));
    if (v.max) validators.push(Validators.max(v.max));
    if (v.pattern) validators.push(Validators.pattern(v.pattern));
    return validators;
  }

  private defaultValue(field: FormFieldConfig): unknown {
    switch (field.type) {
      case 'checkbox': return false;
      case 'number': return null;
      default: return '';
    }
  }
}
