/** Throws to return a specific status + message. */
export class HttpError extends Error {
  constructor(status, message, code) {
    super(message)
    this.status = status
    this.code = code
  }
}

export const dbState = { ready: false }

export function notFound(_req, res) {
  res.status(404).json({ error: 'Not found' })
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res
      .status(err.status)
      .json({ error: err.message, ...(err.code ? { code: err.code } : {}) })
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

/** Blocks the request unless MongoDB is configured and connected. */
export function requireDB(_req, _res, next) {
  if (!dbState.ready) {
    return next(new HttpError(503, 'Database is not connected. Add MONGODB_URI to backend/.env.'))
  }
  next()
}
