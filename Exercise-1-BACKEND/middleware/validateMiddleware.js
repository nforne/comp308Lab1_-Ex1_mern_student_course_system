// middleware/validateMiddleware.js
// Lightweight request body validator usable without extra dependencies.
// Usage examples:
//   const { validate } = require('../middleware/validateMiddleware');
//   router.post('/students', validate({
//     studentNumber: { required: true, type: 'string' },
//     email: { required: true, type: 'email' },
//     password: { required: true, type: 'string', min: 8 }
//   }), studentController.createStudent);

const emailRegex = /^\S+@\S+\.\S+$/;

function buildError(field, reason) {
  return { field, reason };
}

function checkType(value, type) {
  if (value == null) return false;
  switch (type) {
    case 'string':
      return typeof value === 'string';
    case 'number':
      return typeof value === 'number' && !Number.isNaN(value);
    case 'boolean':
      return typeof value === 'boolean';
    case 'array':
      return Array.isArray(value);
    case 'email':
      return typeof value === 'string' && emailRegex.test(value);
    default:
      return true;
  }
}

/**
 * validate(schema)
 * schema: {
 *   fieldName: { required?: bool, type?: 'string'|'number'|'email'|'array'|'boolean', min?: number, max?: number, pattern?: RegExp }
 * }
 */
function validate(schema = {}) {
  return (req, res, next) => {
    const errors = [];

    const body = req.body || {};

    for (const [field, rules] of Object.entries(schema)) {
      const val = body[field];

      if (rules.required && (val === undefined || val === null || val === '')) {
        errors.push(buildError(field, 'required'));
        continue;
      }

      if (val === undefined || val === null) continue;

      if (rules.type && !checkType(val, rules.type)) {
        errors.push(buildError(field, `invalid type, expected ${rules.type}`));
        continue;
      }

      if (rules.min != null && typeof val === 'string' && val.length < rules.min) {
        errors.push(buildError(field, `min length ${rules.min}`));
      }

      if (rules.max != null && typeof val === 'string' && val.length > rules.max) {
        errors.push(buildError(field, `max length ${rules.max}`));
      }

      if (rules.pattern && typeof val === 'string' && !rules.pattern.test(val)) {
        errors.push(buildError(field, 'pattern mismatch'));
      }

      if (rules.custom && typeof rules.custom === 'function') {
        try {
          const ok = rules.custom(val, req);
          if (ok === false) errors.push(buildError(field, 'custom validation failed'));
        } catch (err) {
          errors.push(buildError(field, 'custom validator error'));
        }
      }
    }

    if (errors.length) {
      return res.status(400).json({ message: 'Validation failed', errors });
    }

    next();
  };
}

export default { validate };
