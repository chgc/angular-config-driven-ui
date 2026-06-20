import { type ValidatorFn, type AsyncValidatorFn } from '@angular/forms';
import {
  loadRules,
  resolveFromRules,
  getRuleMessage,
  type ResolvedValidator,
} from './rule-engine';

export type { ResolvedValidator };

/** Default URL for the validator rules JSON */
const DEFAULT_RULES_URL = '/assets/validators/rules.json';

/** Whether rules have been loaded */
let rulesLoaded = false;
let loadPromise: Promise<void> | null = null;

/**
 * Ensure the rule registry is loaded (fetched once, cached).
 * Safe to call multiple times — subsequent calls return the cached promise.
 */
export async function ensureRulesLoaded(url = DEFAULT_RULES_URL): Promise<void> {
  if (rulesLoaded) return;
  if (loadPromise) return loadPromise;

  loadPromise = loadRules(url).then(() => {
    rulesLoaded = true;
  });

  return loadPromise;
}

/**
 * Resolve a custom validator by name from the externally-loaded rule registry.
 * The rules JSON is fetched from `/assets/validators/rules.json` at runtime —
 * it is NOT part of the application bundle.
 *
 * Returns both sync and async validators (one or both may be undefined).
 *
 * @example
 * ```ts
 * const v = await resolveCustomValidator('phoneFormat');
 * if (v?.sync) control.addValidators(v.sync);
 *
 * const v2 = await resolveCustomValidator('usernameAvailable');
 * if (v2?.async) control.addAsyncValidators(v2.async);
 * ```
 */
export async function resolveCustomValidator(name: string): Promise<ResolvedValidator | undefined> {
  await ensureRulesLoaded();
  return resolveFromRules(name);
}

/** Get the error message for a custom validator rule */
export function getValidatorMessage(name: string): string | undefined {
  return getRuleMessage(name);
}
