import { Router } from 'express'
import { dbState, requireDB } from '../middleware/error.js'
import { createOrder, trackOrder } from '../controllers/orderController.js'
import {
  bulkRequest,
  createResellerOrder,
  forgotPassword,
  login,
  logout,
  me,
  register,
  resetPassword,
  updateMe,
  listOrders,
} from '../controllers/resellerController.js'
import { getOptions, submitPayment } from '../controllers/paymentController.js'
import { createReview, listReviews } from '../controllers/reviewController.js'
import { chat } from '../controllers/aiSupportController.js'
import { botCatalogue } from '../controllers/botController.js'
import { publicCatalogue } from '../controllers/catalogueController.js'

export const apiRouter = Router()

/* ---------- infrastructure-free routes ---------- */

apiRouter.get('/health', (_req, res) =>
  res.json({ ok: true, service: 'weber-store-api', db: dbState.ready }),
)
apiRouter.post('/ai-support', chat)
apiRouter.get('/bot/catalogue', botCatalogue)
// Answers with the built-in catalogue while the database is unreachable.
apiRouter.get('/catalogue', publicCatalogue)

/* ---------- storefront (needs MongoDB) ---------- */

apiRouter.use(requireDB)

// checkout + tracking
apiRouter.post('/checkout/orders', createOrder)
apiRouter.post('/orders/track', trackOrder)

// payment
apiRouter.get('/payment/options', getOptions)
apiRouter.post('/payment/submit', submitPayment)

// reseller program (cookie session)
apiRouter.post('/reseller/register', register)
apiRouter.post('/reseller/login', login)
apiRouter.post('/reseller/logout', logout)
apiRouter.post('/reseller/forgot-password', forgotPassword)
apiRouter.post('/reseller/reset-password', resetPassword)
apiRouter.post('/reseller/bulk-request', bulkRequest)
apiRouter.route('/reseller/me').get(me).patch(updateMe)
apiRouter.route('/reseller/orders').get(listOrders).post(createResellerOrder)

// reviews
apiRouter.route('/reviews').get(listReviews).post(createReview)

/* The admin portal has its own service in admin/server/ — same database, its own
   deployment (see admin/README.md). Nothing admin lives here any more. */
