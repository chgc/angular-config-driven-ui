/**
 * Credit card number validator (Luhn algorithm).
 *
 * Usage in config:
 * { "type": "js", "errorKey": "creditCard", "src": "/assets/validators/js/credit-card.validator.js" }
 *
 * This file is loaded at runtime — NOT bundled with the app.
 * Deploy updates to this file without redeploying the application.
 */
export default function () {
  return function (control) {
    var value = control.value;
    if (!value || typeof value !== 'string') return null;

    var digits = value.replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19) {
      return { creditCard: { message: 'Card number must have 13\u201319 digits' } };
    }

    // Luhn algorithm
    var sum = 0;
    var alternate = false;
    for (var i = digits.length - 1; i >= 0; i--) {
      var n = parseInt(digits[i], 10);
      if (alternate) {
        n *= 2;
        if (n > 9) n -= 9;
      }
      sum += n;
      alternate = !alternate;
    }

    return sum % 10 === 0 ? null : { creditCard: { message: 'Invalid card number (failed checksum)' } };
  };
}
