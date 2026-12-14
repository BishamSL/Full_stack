import AppError from '../utils/AppError.js';

// validate(schema) -> middleware that parses req.body with a zod schema.
// On success req.body is replaced by the parsed (and stripped) data.
export default (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({
      field: i.path.join('.'),
      message: i.message,
    }));
    return next(new AppError(400, 'Validation failed', details));
  }
  req.body = result.data;
  next();
};
