import {
  Component,
  input,
  output,
  OnInit,
  inject,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
  type ValidatorFn,
  type AsyncValidatorFn,
} from '@angular/forms';
import type { FormFieldConfig, SectionConfig } from '../../core/models/config.model';
import {
  ensureRulesLoaded,
  resolveCustomValidator,
  getValidatorMessage,
} from '../validators/custom-validators';

/**
 * Dynamic form component that builds a Reactive FormGroup from a config-driven
 * field definition array.
 *
 * # Custom Validators
 * Custom validators are NOT bundled with the application. They are defined as
 * JSON rules in `src/assets/validators/rules.json` and loaded via HTTP at runtime.
 * The form is created immediately with all synchronous validators; custom
 * validators are attached asynchronously once the rules JSON finishes loading.
 *
 * ## Sync vs Async Validators
 * - `type: "pattern"` / `type: "crossField"` → sync `ValidatorFn`
 * - `type: "async"` → async `AsyncValidatorFn` (calls external API)
 *
 * To add a new custom validator:
 * 1. Add an entry to `src/assets/validators/rules.json`
 * 2. Reference `"custom": ["<name>"]` in your `display-config.json`
 * 3. No code changes, no rebuild, no redeploy
 */
@Component({
  selector: 'app-dynamic-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './dynamic-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DynamicFormComponent implements OnInit {
  private fb = inject(FormBuilder);

  /** The field definitions from the JSON config */
  readonly fields = input.required<FormFieldConfig[]>();

  /** The parent section config — used for cross-field validators */
  readonly section = input<SectionConfig | null>(null);

  /** Optional initial values for editing */
  readonly initialValues = input<Record<string, unknown>>({});

  /** Emitted on successful submit */
  readonly formSubmit = output<Record<string, unknown>>();

  /** Emitted on cancel */
  readonly formCancel = output<void>();

  form!: FormGroup;

  /** Tracks whether custom validators are still being loaded from the server */
  readonly loadingCustomValidators = signal(false);

  ngOnInit(): void {
    // ── 1. Create form synchronously (immediately available for template) ─
    this.createForm();

    // ── 2. Async attach custom validators from external JSON rules ────────
    this.attachAsyncValidators();
  }

  onSubmit(): void {
    if (this.form.valid) {
      this.formSubmit.emit(this.form.value);
    }
  }

  onCancel(): void {
    this.formCancel.emit();
  }

  /** Return validation error messages for a field */
  getError(field: FormFieldConfig): string {
    const control = this.form.get(field.key);
    if (!control || !control.errors || !control.touched) return '';

    const e = control.errors;

    if (e['required']) return `${field.label} is required`;
    if (e['email']) return 'Please enter a valid email';
    if (e['minlength']) {
      return `${field.label} must be at least ${e['minlength'].requiredLength} characters`;
    }
    if (e['maxlength']) {
      return `${field.label} must not exceed ${e['maxlength'].requiredLength} characters`;
    }
    if (e['min']) {
      return `${field.label} must be at least ${e['min'].min}`;
    }
    if (e['max']) {
      return `${field.label} must be at most ${e['max'].max}`;
    }
    if (e['pattern']) return `Invalid format for ${field.label}`;

    // ── Custom validator error messages (from the rule registry) ─────
    for (const key of Object.keys(e)) {
      if (key === 'pending') continue; // skip internal pending state
      const msg = getValidatorMessage(key);
      if (msg) return msg;
    }

    return 'Invalid value';
  }

  /** Return cross-field error messages shown at the form level */
  get formErrors(): string[] {
    const errors: string[] = [];
    if (!this.form?.errors) return errors;

    for (const key of Object.keys(this.form.errors)) {
      const msg = getValidatorMessage(key);
      if (msg) errors.push(msg);
    }

    return errors;
  }

  // ─── Private helpers ─────────────────────────────────────────────────────

  /** Build the form synchronously with all standard validators */
  private createForm(): void {
    const controls: Record<string, unknown> = {};

    for (const field of this.fields()) {
      const value = this.initialValues()[field.key] ?? this.defaultValue(field.type);
      controls[field.key] = [value, this.buildSyncValidators(field)];
    }

    this.form = this.fb.group(controls);
  }

  /** Async: ensure rules are loaded, then attach custom + cross-field validators */
  private async attachAsyncValidators(): Promise<void> {
    try {
      await ensureRulesLoaded();
    } catch {
      console.warn('[DynamicForm] Failed to load validator rules — custom validators disabled.');
      return;
    }

    const fields = this.fields();
    const customFields: { key: string; names: string[] }[] = [];

    for (const field of fields) {
      if (field.validators.custom?.length) {
        customFields.push({ key: field.key, names: field.validators.custom });
      }
    }

    if (customFields.length === 0 && !this.hasFormValidators()) return;

    this.loadingCustomValidators.set(true);

    // Attach custom validators (field-level or form-level based on resolved.formLevel)
    for (const { key, names } of customFields) {
      let hasFieldLevel = false;

      for (const name of names) {
        const resolved = await resolveCustomValidator(name);
        if (!resolved) continue;

        if (resolved.formLevel) {
          // Form-scoped validator (e.g., JS plugin with scope: 'form')
          if (resolved.sync && this.form) this.form.addValidators(resolved.sync);
          if (resolved.async && this.form) this.form.addAsyncValidators(resolved.async);
        } else {
          // Field-level validator — attach to FormControl
          const control = this.form.get(key);
          if (!control) continue;
          if (resolved.sync) control.addValidators(resolved.sync);
          if (resolved.async) control.addAsyncValidators(resolved.async);
          hasFieldLevel = true;
        }
      }

      // Re-validate the field control after attaching validators
      if (hasFieldLevel) {
        this.form.get(key)?.updateValueAndValidity();
      }
    }

    // Attach cross-field validators
    await this.attachFormValidators();

    this.loadingCustomValidators.set(false);
  }

  /** Attach cross-field validators from the section config */
  private async attachFormValidators(): Promise<void> {
    const section = this.section();
    if (!section?.formValidators?.length) return;

    for (const name of section.formValidators) {
      const resolved = await resolveCustomValidator(name);
      if (!resolved) continue;

      if (resolved.sync && this.form) {
        this.form.addValidators(resolved.sync);
      }
      if (resolved.async && this.form) {
        this.form.addAsyncValidators(resolved.async);
      }
    }

    this.form?.updateValueAndValidity();
  }

  private hasFormValidators(): boolean {
    return (this.section()?.formValidators?.length ?? 0) > 0;
  }

  private defaultValue(type: string): unknown {
    switch (type) {
      case 'checkbox': return false;
      case 'number': return null;
      default: return '';
    }
  }

  private buildSyncValidators(field: FormFieldConfig): ValidatorFn[] {
    const validators: ValidatorFn[] = [];
    const v = field.validators;

    if (v.required) validators.push(Validators.required);
    if (v.email) validators.push(Validators.email);
    if (v.minLength) validators.push(Validators.minLength(v.minLength));
    if (v.maxLength) validators.push(Validators.maxLength(v.maxLength));
    if (v.min) validators.push(Validators.min(v.min));
    if (v.max) validators.push(Validators.max(v.max));
    if (v.pattern) validators.push(Validators.pattern(v.pattern));

    return validators;
  }
}
