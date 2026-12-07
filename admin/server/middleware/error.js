/* Mirrored from backend/src/middleware/error.js — do not edit here.
   Change the file in backend/src and run `npm run sync:admin-server` (in backend/). */

/** Throws to return a specific status + message. `errors` maps field names to messages for forms. */
export class HttpError extends Error {
  constructor(status, message, code, errors) {
    super(message)
    this.status = status
    this.code = code
    this.errors = errors
  }
}

/**
 * `ready` — MongoDB is connected right now; `configured` — a connection string is present;
 * `retrying` — a connection attempt failed and the background retries have started.
 */
export const dbState = { ready: false, configured: false, retrying: false }

export const DB_UNREACHABLE = 'The database is temporarily unreachable. Please try again shortly.'

/** True for the errors the driver raises while Atlas cannot be reached. */
export const isDatabaseOutage = (error) =>
  /^(Mongoose)?(Mongo)?(ServerSelection|Network|NotConnected|NetworkTimeout)Error$/.test(
    String(error?.name ?? ''),
  ) ||
  /buffering timed out|before initial connection is complete/i.test(String(error?.message ?? ''))

export function notFound(_req, res) {
  res.status(404).json({ error: 'Not found' })
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({
      error: err.message,
      ...(err.code ? { code: err.code } : {}),
      ...(err.errors ? { errors: err.errors } : {}),
    })
  }
  // The request hit the database exactly while Atlas became unreachable.
  if (isDatabaseOutage(err)) {
    console.warn('[error] database temporarily unreachable:', err.message)
    return res.status(503).json({ error: DB_UNREACHABLE })
  }
  // Malformed / oversized JSON bodies from express.json()
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body' })
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request body too large' })
  if (err?.name === 'ValidationError' || err?.name === 'CastError') {
    return res.status(400).json({ error: err.message })
  }
  console.error('[error]', err)
  res.status(500).json({ error: 'Something went wrong' })
}

/** Wrap async controllers so thrown errors reach the error handler. */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next)
}

/** Blocks the request while MongoDB is not connected (no connection string, or Atlas unreachable). */
export function requireDB(_req, _res, next) {
  if (dbState.ready) return next()
  next(
    new HttpError(
      503,
      dbState.configured ? DB_UNREACHABLE : 'Database is not connected. Add MONGODB_URI to backend/.env.',
    ),
  )
}
