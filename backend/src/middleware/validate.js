/**
 * Validates and cleans request parts with Zod schemas:
 *   router.post('/', validate({ body: schema }), handler)
 * The parsed result replaces the original (unknown keys removed, values trimmed etc.).
 * A failure throws a ZodError, which errorHandler turns into 400 VALIDATION_ERROR.
 *
 * @param {{ body?: import('zod').ZodType, query?: import('zod').ZodType, params?: import('zod').ZodType }} schemas
 */
export function validate(schemas) {
  return (req, res, next) => {
    if (schemas.params) req.params = schemas.params.parse(req.params);
    if (schemas.query) {
      // In Express 5 req.query is a getter, so replace it with an own property.
      Object.defineProperty(req, 'query', {
        value: schemas.query.parse(req.query),
        writable: true,
        enumerable: true,
        configurable: true,
      });
    }
    if (schemas.body) req.body = schemas.body.parse(req.body ?? {});
    next();
  };
}
