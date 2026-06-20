import { type ValidatorFn, type AsyncValidatorFn, type AbstractControl, type ValidationErrors } from '@angular/forms';

/**
 * Cache for already-loaded JS validators.
 */
const validatorCache = new Map<string, ValidatorFn>();

/**
 * Load a JS validator function from an external file.
 *
 * The file must be an ES module with a default export that is a factory function:
 * ```js
 * export default function() {
 *   return function(control) {
 *     // return null (valid) or { errorKey: ... } (invalid)
 *   };
 * }
 * ```
 *
 * The file is fetched at runtime and evaluated via a Blob URL + dynamic import.
 * It is NOT bundled with the application — deploy updates to the file
 * without rebuilding or redeploying the app.
 *
 * @param src  URL to the validator JS file (e.g., `/assets/validators/js/my-rule.js`)
 * @returns    A ValidatorFn (sync) or throws if loading fails
 */
export async function loadJsValidator(src: string): Promise<ValidatorFn> {
  // Return cached if already loaded
  const cached = validatorCache.get(src);
  if (cached) return cached;

  // Fetch the JS file
  const response = await fetch(src);
  if (!response.ok) {
    throw new Error(`[JSValidator] Failed to fetch ${src}: ${response.status}`);
  }
  const code = await response.text();

  // Create a Blob URL and import it as an ES module
  const blob = new Blob([code], { type: 'application/javascript' });
  const blobUrl = URL.createObjectURL(blob);

  try {
    const module = await import(/* @vite-ignore */ blobUrl);
    const factory = module.default as (() => ValidatorFn) | undefined;

    if (typeof factory !== 'function') {
      throw new Error(`[JSValidator] ${src} does not export a default factory function.`);
    }

    const validator = factory();
    validatorCache.set(src, validator);
    return validator;
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

/**
 * Create an async wrapper around a JS validator.
 * Useful when the JS validator performs async operations (e.g., fetch inside).
 */
export function toAsyncValidator(syncFn: ValidatorFn): AsyncValidatorFn {
  return (control: AbstractControl): Promise<ValidationErrors | null> => {
    try {
      return Promise.resolve(syncFn(control));
    } catch (err) {
      return Promise.resolve({ asyncJsError: true });
    }
  };
}
