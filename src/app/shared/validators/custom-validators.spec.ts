import { FormControl, FormGroup } from '@angular/forms';
import {
  loadRules,
  resolveFromRules,
  getRuleMessage,
  hasRule,
  type ValidatorRule,
} from './rule-engine';
import { loadJsValidator } from './js-validator-loader';

// ─── Test rules ────────────────────────────────────────────────────────────

const TEST_RULES: Record<string, ValidatorRule> = {
  phoneFormat: {
    type: 'pattern',
    pattern: '^\\+\\d{1,3}-\\d{2,4}-\\d{3,4}-\\d{4}$',
    errorKey: 'phoneFormat',
    message: 'Phone must be in +X-XXX-XXX-XXXX format',
  },
  adminAgeMinimum: {
    type: 'crossField',
    errorKey: 'adminAgeMinimum',
    message: 'Admins must be at least 21 years old.',
    dependantField: 'role',
    dependantValue: 'Admin',
    validatedField: 'age',
    rule: { type: 'min', value: 21 },
  },
  usernameAvailable: {
    type: 'async',
    errorKey: 'usernameAvailable',
    message: 'This username is already taken.',
    request: { method: 'GET', url: '/api/check-username?username={value}' },
    responseField: 'available',
    debounceMs: 0,
  },
  creditCard: {
    type: 'js',
    errorKey: 'creditCard',
    message: 'Invalid credit card number.',
    src: '/assets/validators/js/credit-card.validator.js',
  },
};

async function initRules(): Promise<void> {
  const blob = new Blob([JSON.stringify(TEST_RULES)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  await loadRules(url);
  URL.revokeObjectURL(url);
}

// ─── JS validator code used in tests ───────────────────────────────────────

const CREDIT_CARD_VALIDATOR_CODE = [
  'export default function() {',
  '  return function(control) {',
  '    var val = control.value;',
  "    if (!val || typeof val !== 'string') return null;",
  "    var d = val.replace(/\\D/g, '');",
  "    if (d.length < 13) return { creditCard: { message: 'too short' } };",
  '    var sum = 0, alt = false;',
  '    for (var i = d.length - 1; i >= 0; i--) {',
  '      var n = parseInt(d[i], 10);',
  '      if (alt) { n *= 2; if (n > 9) n -= 9; }',
  '      sum += n; alt = !alt;',
  '    }',
  "    return sum % 10 === 0 ? null : { creditCard: { message: 'bad checksum' } };",
  '  };',
  '};',
].join('\n');

// ─── Pattern rule tests ────────────────────────────────────────────────────

describe('phoneFormat (sync — pattern)', () => {
  beforeAll(async () => await initRules());

  it('should accept valid format', async () => {
    const r = await resolveFromRules('phoneFormat');
    expect(r?.sync!(new FormControl('+1-555-123-4567'))).toBeNull();
    expect(r?.sync!(new FormControl('+44-20-7946-0958'))).toBeNull();
  });

  it('should reject invalid format', async () => {
    const r = await resolveFromRules('phoneFormat');
    expect(r?.sync!(new FormControl('abc'))).toEqual({ phoneFormat: { value: 'abc' } });
  });
});

// ─── Cross-field rule tests ────────────────────────────────────────────────

describe('adminAgeMinimum (sync — crossField)', () => {
  beforeAll(async () => await initRules());

  it('should error when Admin and age < 21', async () => {
    const r = await resolveFromRules('adminAgeMinimum');
    const g = new FormGroup({ role: new FormControl('Admin'), age: new FormControl(18) });
    expect(r?.sync!(g)).toEqual({ adminAgeMinimum: { dependantField: 'role', validatedField: 'age' } });
  });

  it('should pass when not Admin', async () => {
    const r = await resolveFromRules('adminAgeMinimum');
    const g = new FormGroup({ role: new FormControl('Editor'), age: new FormControl(18) });
    expect(r?.sync!(g)).toBeNull();
  });
});

// ─── Async rule tests ──────────────────────────────────────────────────────

describe('usernameAvailable (async — GET)', () => {
  beforeAll(async () => await initRules());

  it('should return async validator', async () => {
    const r = await resolveFromRules('usernameAvailable');
    expect(r?.async).toBeDefined();
    expect(r?.sync).toBeUndefined();
  });

  it('should resolve valid when API returns available: true', async () => {
    spyOn(window, 'fetch').and.resolveTo(new Response(JSON.stringify({ available: true })));
    const r = await resolveFromRules('usernameAvailable');
    expect(await r!.async!(new FormControl('newuser'))).toBeNull();
  });

  it('should resolve invalid when API returns available: false', async () => {
    spyOn(window, 'fetch').and.resolveTo(new Response(JSON.stringify({ available: false })));
    const r = await resolveFromRules('usernameAvailable');
    expect(await r!.async!(new FormControl('taken'))).toEqual({ usernameAvailable: true });
  });

  it('should fail on HTTP error', async () => {
    spyOn(window, 'fetch').and.rejectWith(new Error('Network error'));
    const r = await resolveFromRules('usernameAvailable');
    expect(await r!.async!(new FormControl('test'))).toEqual({ usernameAvailable: true });
  });
});

// ─── JS plugin tests ───────────────────────────────────────────────────────

describe('creditCard (JS plugin — external file)', () => {
  beforeAll(async () => await initRules());

  /** Each test sets up its own fetch mock so there is no cross-test dependency. */
  function mockFetchForValidator(): void {
    spyOn(window, 'fetch').and.resolveTo(
      new Response(CREDIT_CARD_VALIDATOR_CODE, {
        headers: { 'Content-Type': 'application/javascript' },
      }),
    );
  }

  it('should load and validate a valid card number', async () => {
    mockFetchForValidator();
    const r = await resolveFromRules('creditCard');
    expect(r?.sync).toBeDefined();
    expect(r!.sync!(new FormControl('4111111111111111'))).toBeNull();
  });

  it('should reject an invalid card number', async () => {
    mockFetchForValidator();
    const r = await resolveFromRules('creditCard');
    expect(r!.sync!(new FormControl('1234567890123456'))).toEqual({
      creditCard: { message: 'bad checksum' },
    });
  });

  it('should return null for empty value', async () => {
    mockFetchForValidator();
    const r = await resolveFromRules('creditCard');
    expect(r!.sync!(new FormControl(''))).toBeNull();
    expect(r!.sync!(new FormControl(null))).toBeNull();
  });
});

describe('loadJsValidator — direct usage', () => {
  it('should fetch and compile a JS validator file', async () => {
    const jsCode = [
      'export default function() {',
      '  return function(control) {',
      "    return control.value === 'pass' ? null : { myRule: true };",
      '  };',
      '};',
    ].join('\n');

    spyOn(window, 'fetch').and.resolveTo(
      new Response(jsCode, { headers: { 'Content-Type': 'application/javascript' } }),
    );

    const validator = await loadJsValidator('/assets/validators/js/my-test.js');
    expect(validator(new FormControl('pass'))).toBeNull();
    expect(validator(new FormControl('fail'))).toEqual({ myRule: true });
  });

  it('should throw on fetch failure', async () => {
    spyOn(window, 'fetch').and.resolveTo(new Response('Not found', { status: 404 }));
    await expectAsync(loadJsValidator('/assets/validators/js/missing.js')).toBeRejected();
  });
});

// ─── Rule metadata helpers ─────────────────────────────────────────────────

describe('getRuleMessage', () => {
  beforeAll(async () => await initRules());

  it('should return message for known rules', () => {
    expect(getRuleMessage('creditCard')).toBe('Invalid credit card number.');
  });
});

describe('resolveFromRules — unknown', () => {
  beforeAll(async () => await initRules());

  it('should return undefined', async () => {
    expect(await resolveFromRules('nonExistent')).toBeUndefined();
  });
});
