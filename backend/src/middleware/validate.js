import AppError from '../utils/AppError.js';

// Where the parsed result is stored. In Express 5 req.query is a read-only getter, so parsed
// query/params go on separate properties instead of overwriting the originals.
const TARGET = { body: 'body', query: 'validatedQuery', params: 'validatedParams' };

// validate(schema, source = 'body') -> middleware that parses req[source] with a zod schema.
// On success the parsed (coerced, defaulted, unknown-keys-stripped) data replaces the input.
export default (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({
      field: i.path.join('.'),
      message: i.message,
    }));
    return next(new AppError(400, 'Validation failed', details));
  }
  req[TARGET[source]] = result.data;
  next();
};
