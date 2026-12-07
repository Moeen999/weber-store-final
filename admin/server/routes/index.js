import { Router } from 'express'
import { dbState, requireDB } from '../middleware/error.js'
import { adminWriteAllowed, requireAdmin } from '../middleware/auth.js'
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
  listOrders,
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

apiRouter.get('/health', (_req, res) =>
  res.json({ ok: true, service: 'weber-admin-api', db: dbState.ready }),
)

/* ---------- the admin API (the store's storefront endpoints live in the store backend) ---------- */

// Only the portal's own origin may change anything; every route below needs MongoDB.
apiRouter.use('/admin', requireDB, adminWriteAllowed)

// Signing in needs the database but not a session.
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

// orders
apiRouter.get('/admin/orders', listOrders)
apiRouter.patch('/admin/orders/:id', updateOrder)

// payment proofs
apiRouter.get('/admin/payment-submissions', listPaymentSubmissions)
apiRouter.patch('/admin/payment-submissions/:id', reviewPaymentSubmission)
apiRouter.get('/admin/payment-submissions/:id/proof', paymentProof)

// resellers + quotations
apiRouter.get('/admin/resellers', listResellers)
apiRouter.patch('/admin/resellers/:id', updateReseller)
apiRouter.get('/admin/bulk-requests', listBulkRequests)
apiRouter.patch('/admin/bulk-requests/:id', reviewBulkRequest)

// reviews
apiRouter.get('/admin/reviews', listAllReviews)
apiRouter.patch('/admin/reviews/:id', updateReview)

// receiving details
apiRouter.route('/admin/payment-settings').get(getSettings).put(updateSettings)
