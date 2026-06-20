import { type ValidatorFn, type AsyncValidatorFn, type AbstractControl, type ValidationErrors } from '@angular/forms';
import { loadJsValidator, toAsyncValidator } from './js-validator-loader';

// ─── JSON rule schema types ────────────────────────────────────────────────

/** A pattern-matching rule (applied to a single FormControl) */
interface PatternRule {
  type: 'pattern';
  pattern: string;
  errorKey: string;
  message: string;
  description?: string;
}

/** A cross-field rule (applied to the entire FormGroup) */
interface CrossFieldRule {
  type: 'crossField';
  errorKey: string;
  message: string;
  description?: string;
  dependantField: string;
  dependantValue: unknown;
  validatedField: string;
  rule: FieldCheck;
}

/** A min/max check within a cross-field rule */
interface FieldCheck {
  type: 'min' | 'max';
  value: number;
}

/** HTTP request configuration for an async validation rule */
interface AsyncRequestConfig {
  url: string;
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: Record<string, string>;
}

/** An async rule that calls an external API */
interface AsyncRule {
  type: 'async';
  errorKey: string;
  message: string;
  description?: string;
  request: AsyncRequestConfig;
  responseField?: string;
  debounceMs?: number;
}

/**
 * A JS plugin rule — loads a validator function from an external .js file.
 *
 * The file must be an ES module with a default export:
 * ```js
 * export default function() {
 *   return function(control) {
 *     return null; // or { errorKey: ... }
 *   };
 * }
 * ```
 *
 * The file is fetched at runtime and evaluated via Blob URL + dynamic import.
 * It is NOT bundled — deploy updates without rebuilding the app.
 */
interface JsRule {
  type: 'js';
  errorKey: string;
  message: string;
  description?: string;
  /** URL to the JS validator file (e.g., `/assets/validators/js/my-rule.js`) */
  src: string;
  /**
   * Scope: 'field' (default) applies to FormControl, 'form' applies to FormGroup.
   */
  scope?: 'field' | 'form';
  /**
   * If true, the validator is treated as async and wrapped in a Promise.
   * Use this if the JS function itself does async work (e.g., fetch inside).
   */
  async?: boolean;
}

/** Union of all supported rule types */
export type ValidatorRule = PatternRule | CrossFieldRule | AsyncRule | JsRule;

/** Result of resolving a validator — may contain sync and/or async ValidatorFn */
export interface ResolvedValidator {
  /** Synchronous validator */
  sync?: ValidatorFn;
  /** Asynchronous validator */
  async?: AsyncValidatorFn;
  /** Whether this validator should be applied at form level (cross-field) */
  formLevel?: boolean;
}

// ─── Rule engine ───────────────────────────────────────────────────────────

let ruleRegistry: Record<string, ValidatorRule> = {};

/**
 * Load validator rules from a JSON endpoint.
 */
export async function loadRules(url: string): Promise<void> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load validator rules from ${url}: ${res.status}`);
  }
  ruleRegistry = await res.json() as Record<string, ValidatorRule>;
}

/**
 * Resolve a validator by name from the loaded rules.
 * For `type: "js"` rules, this fetches and evaluates the JS file (async).
 *
 * @returns ResolvedValidator with sync and/or async validators, or undefined if not found.
 */
export async function resolveFromRules(name: string): Promise<ResolvedValidator | undefined> {
  const rule = ruleRegistry[name];
  if (!rule) return undefined;
  return compileRule(rule);
}

/**
 * Compile a JSON rule definition into validator function(s).
 * JS rules trigger a network fetch + module import.
 */
async function compileRule(rule: ValidatorRule): Promise<ResolvedValidator> {
  switch (rule.type) {
    case 'pattern':
      return { sync: compilePatternRule(rule) };
    case 'crossField':
      return { sync: compileCrossFieldRule(rule), formLevel: true };
    case 'async':
      return { async: compileAsyncRule(rule) };
    case 'js':
      return compileJsRule(rule);
    default:
      console.warn(`[RuleEngine] Unknown rule type: ${(rule as ValidatorRule).type}`);
      return {};
  }
}

// ─── Pattern rule compiler ─────────────────────────────────────────────────

function compilePatternRule(rule: PatternRule): ValidatorFn {
  const regex = new RegExp(rule.pattern);
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;
    if (!value || typeof value !== 'string') return null;
    return regex.test(value.trim())
      ? null
      : { [rule.errorKey]: { value } };
  };
}

// ─── Cross-field rule compiler ─────────────────────────────────────────────

function compileCrossFieldRule(rule: CrossFieldRule): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const dependantValue = group.get(rule.dependantField)?.value;
    const validatedValue = group.get(rule.validatedField)?.value;

    if (dependantValue !== rule.dependantValue) return null;

    const error = checkField(rule.rule, validatedValue);
    if (error) {
      return { [rule.errorKey]: { dependantField: rule.dependantField, validatedField: rule.validatedField } };
    }
    return null;
  };
}

function checkField(check: FieldCheck, value: unknown): boolean {
  if (value == null || value === '') return true;
  const num = Number(value);
  if (Number.isNaN(num)) return true;
  switch (check.type) {
    case 'min': return num < check.value;
    case 'max': return num > check.value;
    default: return false;
  }
}

// ─── Async rule compiler (API-backed) ──────────────────────────────────────

function compileAsyncRule(rule: AsyncRule): AsyncValidatorFn {
  const { request, responseField = 'valid', debounceMs = 300 } = rule;

  return (control: AbstractControl): Promise<ValidationErrors | null> => {
    const value = control.value;
    if (!value || typeof value !== 'string') return Promise.resolve(null);

    return triggerAsyncValidation(value, request, responseField, debounceMs)
      .then((valid) => valid ? null : { [rule.errorKey]: true })
      .catch(() => ({ [rule.errorKey]: true }));
  };
}

async function triggerAsyncValidation(
  value: string,
  request: AsyncRequestConfig,
  responseField: string,
  _debounceMs: number,
): Promise<boolean> {
  const encodedValue = encodeURIComponent(value);
  const url = request.url.replace(/\{value\}/g, encodedValue);
  const method = request.method?.toUpperCase() ?? 'GET';

  const fetchOptions: RequestInit = { method, headers: { ...request.headers } };

  if (method === 'POST' && request.body) {
    const body: Record<string, string> = {};
    for (const [k, v] of Object.entries(request.body)) {
      body[k] = v.replace(/\{value\}/g, value);
    }
    fetchOptions.body = JSON.stringify(body);
    fetchOptions.headers = {
      'Content-Type': 'application/json',
      ...fetchOptions.headers,
    };
  }

  const res = await fetch(url, fetchOptions);
  if (!res.ok) return false;

  const data = await res.json();
  return Boolean(data[responseField]);
}

// ─── JS plugin rule compiler (external file) ───────────────────────────────

async function compileJsRule(rule: JsRule): Promise<ResolvedValidator> {
  try {
    const validatorFn = await loadJsValidator(rule.src);

    const result: ResolvedValidator = {
      sync: rule.async ? undefined : validatorFn,
      async: rule.async ? toAsyncValidator(validatorFn) : undefined,
      formLevel: rule.scope === 'form',
    };

    return result;
  } catch (err) {
    console.error(`[RuleEngine] Failed to load JS validator "${rule.errorKey}" from ${rule.src}:`, err);
    // Return a no-op validator that shows a configuration error
    const errorFn = (): ValidationErrors | null => ({ [rule.errorKey]: { configError: true } });
    return {
      sync: errorFn,
      formLevel: rule.scope === 'form',
    };
  }
}

// ─── Public helpers ────────────────────────────────────────────────────────

/** Get the error message for a given rule name */
export function getRuleMessage(name: string): string | undefined {
  return ruleRegistry[name]?.message;
}

/** Check if a rule name exists in the registry */
export function hasRule(name: string): boolean {
  return name in ruleRegistry;
}

/** Get rule metadata (for debugging / inspection) */
export function getRuleInfo(name: string): ValidatorRule | undefined {
  return ruleRegistry[name];
}
