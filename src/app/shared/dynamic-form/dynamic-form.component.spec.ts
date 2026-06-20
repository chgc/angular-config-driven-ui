import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DynamicFormComponent } from './dynamic-form.component';
import { FormFieldConfig } from '../../core/models/config.model';
import { ensureRulesLoaded } from '../validators/custom-validators';

describe('DynamicFormComponent', () => {
  let component: DynamicFormComponent;
  let fixture: ComponentFixture<DynamicFormComponent>;

  const mockFields: FormFieldConfig[] = [
    { key: 'name', label: 'Name', type: 'text', validators: { required: true, minLength: 2 } },
    { key: 'email', label: 'Email', type: 'email', validators: { required: true, email: true } },
    { key: 'role', label: 'Role', type: 'select', options: ['Admin', 'User'], validators: { required: true } },
    { key: 'active', label: 'Active', type: 'checkbox', validators: {} },
    { key: 'age', label: 'Age', type: 'number', validators: { min: 18, max: 120 } },
  ];

  /**
   * Pre-load validator rules into the engine using a Blob URL
   * so that tests don't need a real HTTP server.
   * Uses `ensureRulesLoaded` so the internal cache flags are set correctly.
   */
  async function initRules(): Promise<void> {
    const rules = {
      phoneFormat: {
        type: 'pattern',
        pattern: '^\\+\\d{1,3}-\\d{2,4}-\\d{3,4}-\\d{4}$',
        errorKey: 'phoneFormat',
        message: 'Phone must be in +X-XXX-XXX-XXXX format',
      },
      username: {
        type: 'pattern',
        pattern: '^[a-zA-Z0-9_-]{3,20}$',
        errorKey: 'username',
        message: 'Username: 3–20 chars, letters, digits, _, - only',
      },
    };
    const blob = new Blob([JSON.stringify(rules)], { type: 'application/json' });
    await ensureRulesLoaded(URL.createObjectURL(blob));
  }

  /** Helper: create the component and wait for async ngOnInit to settle */
  async function createComponent(): Promise<void> {
    fixture = TestBed.createComponent(DynamicFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('fields', mockFields);
    fixture.detectChanges();          // triggers async ngOnInit (fetch rules + build form)
    await fixture.whenStable();       // wait for async operations
    fixture.detectChanges();          // update view after async init
  }

  beforeAll(async () => {
    await initRules();
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DynamicFormComponent],
    }).compileComponents();

    await createComponent();
  });

  it('should create the form with controls for each field', () => {
    expect(component.form).toBeTruthy();
    expect(component.form.contains('name')).toBeTrue();
    expect(component.form.contains('email')).toBeTrue();
    expect(component.form.contains('role')).toBeTrue();
    expect(component.form.contains('active')).toBeTrue();
    expect(component.form.contains('age')).toBeTrue();
  });

  it('should set default values based on field type', () => {
    expect(component.form.get('name')?.value).toBe('');
    expect(component.form.get('active')?.value).toBeFalse();
    expect(component.form.get('age')?.value).toBeNull();
  });

  it('should apply required validator when configured', () => {
    const nameControl = component.form.get('name');
    nameControl?.setValue('');
    nameControl?.markAsTouched();
    fixture.detectChanges();

    expect(nameControl?.errors?.['required']).toBeTruthy();
  });

  it('should apply email validator when configured', () => {
    const emailControl = component.form.get('email');
    emailControl?.setValue('not-an-email');
    emailControl?.markAsTouched();
    fixture.detectChanges();

    expect(emailControl?.errors?.['email']).toBeTruthy();
  });

  it('should apply minLength validator when configured', () => {
    const nameControl = component.form.get('name');
    nameControl?.setValue('A');
    nameControl?.markAsTouched();
    fixture.detectChanges();

    expect(nameControl?.errors?.['minlength']).toBeTruthy();
  });

  it('should emit formSubmit on valid submit', () => {
    spyOn(component.formSubmit, 'emit');

    component.form.get('name')?.setValue('Alice');
    component.form.get('email')?.setValue('alice@test.com');
    component.form.get('role')?.setValue('Admin');
    component.form.get('age')?.setValue(25);
    component.form.get('active')?.setValue(true);

    component.onSubmit();

    expect(component.formSubmit.emit).toHaveBeenCalledWith({
      name: 'Alice',
      email: 'alice@test.com',
      role: 'Admin',
      age: 25,
      active: true,
    });
  });

  it('should NOT emit formSubmit when form is invalid', () => {
    spyOn(component.formSubmit, 'emit');

    component.onSubmit();

    expect(component.formSubmit.emit).not.toHaveBeenCalled();
  });

  it('should emit formCancel on cancel', () => {
    spyOn(component.formCancel, 'emit');

    component.onCancel();

    expect(component.formCancel.emit).toHaveBeenCalled();
  });

  it('should return correct error messages', () => {
    const nameField = mockFields[0];

    // Required error
    const nameControl = component.form.get('name');
    nameControl?.setValue('');
    nameControl?.markAsTouched();
    nameControl?.updateValueAndValidity();
    expect(component.getError(nameField)).toBe('Name is required');

    // MinLength error
    nameControl?.setValue('A');
    nameControl?.updateValueAndValidity();
    expect(component.getError(nameField)).toBe('Name must be at least 2 characters');
  });
});
