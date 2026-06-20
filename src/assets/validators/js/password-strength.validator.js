/**
 * Password strength validator.
 * Scores password and returns error if below minimum score.
 *
 * Scoring:
 *   +1 for length >= 8
 *   +1 for has uppercase
 *   +1 for has lowercase
 *   +1 for has digit
 *   +1 for has special char
 *   Minimum score: 3
 *
 * Usage in config:
 * { "type": "js", "errorKey": "passwordStrength", "src": "/assets/validators/js/password-strength.validator.js" }
 */
export default function () {
  var MIN_SCORE = 3;

  return function (control) {
    var value = control.value;
    if (!value || typeof value !== 'string') return null;

    var score = 0;
    if (value.length >= 8) score++;
    if (/[A-Z]/.test(value)) score++;
    if (/[a-z]/.test(value)) score++;
    if (/[0-9]/.test(value)) score++;
    if (/[^A-Za-z0-9]/.test(value)) score++;

    return score >= MIN_SCORE
      ? null
      : { passwordStrength: { score: score, minScore: MIN_SCORE } };
  };
}
