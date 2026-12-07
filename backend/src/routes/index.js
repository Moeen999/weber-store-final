import { Router } from 'express'
import { dbState, requireDB } from '../middleware/error.js'
import { adminWriteAllowed, requireAdmin } from '../middleware/auth.js'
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
import { adminLogin, adminLogout, adminMe } from '../controllers/adminAuthController.js'
import {
  createProduct,
  deleteProduct,
  listProducts,
  updateProduct,
  uploadProductImage,
} from '../controllers/adminCatalogueController.js'
import {
  getSettings,
  listAllReviews,
  listBulkRequests,
  listOrders as listAllOrders,
  listPaymentSubmissions,
  listResellers,
  overview,
  paymentProof,
  reviewBulkRequest,
  reviewPaymentSubmission,
  updateOrder,
  updateReseller,
  updateReview,
  updateSettings,
} from '../controllers/adminController.js'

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

/* ---------- admin (admin portal session, or header `x-admin-secret` for scripts) ---------- */

// Only the portal itself may change anything; signing in needs the database but not a session.
apiRouter.use('/admin', adminWriteAllowed)
apiRouter.post('/admin/auth/login', adminLogin)
apiRouter.post('/admin/auth/logout', adminLogout)

apiRouter.use('/admin', requireAdmin)
apiRouter.get('/admin/auth/me', adminMe)
apiRouter.get('/admin/overview', overview)

// inventory
apiRouter.get('/admin/products', listProducts)
apiRouter.post('/admin/products', uploadProductImage, createProduct)
apiRouter.patch('/admin/products/:productId', uploadProductImage, updateProduct)
apiRouter.delete('/admin/products/:productId', deleteProduct)

apiRouter.get('/admin/orders', listAllOrders)
apiRouter.patch('/admin/orders/:id', updateOrder)
apiRouter.get('/admin/payment-submissions', listPaymentSubmissions)
apiRouter.patch('/admin/payment-submissions/:id', reviewPaymentSubmission)
apiRouter.get('/admin/payment-submissions/:id/proof', paymentProof)
apiRouter.get('/admin/resellers', listResellers)
apiRouter.patch('/admin/resellers/:id', updateReseller)
apiRouter.get('/admin/bulk-requests', listBulkRequests)
apiRouter.patch('/admin/bulk-requests/:id', reviewBulkRequest)
apiRouter.get('/admin/reviews', listAllReviews)
apiRouter.patch('/admin/reviews/:id', updateReview)
apiRouter.route('/admin/payment-settings').get(getSettings).put(updateSettings)
