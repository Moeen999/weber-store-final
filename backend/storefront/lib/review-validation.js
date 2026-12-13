// Generated from frontend/src/lib/review-validation.ts by `npm run sync:storefront` — edit the storefront's file, not this one.
// SHARED MODULE — also imported by backend/ (Node type-stripping + backend/src/config/ts-hooks.mjs).
// Keep it dependency-free apart from other @/lib or @/data modules.
import { REVIEW_CATEGORIES,                     } from './review-types.js'

                         
                  
               
                          
                          
                
               
                
                         
               
 

                             
                                           
                                                    

const cleanText = (value         , max        ) =>
  String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const categoryValues = new Set(REVIEW_CATEGORIES.map((category) => category.value))

export function validateReviewSubmission(input         )                         {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, errors: { form: 'Please complete the review form.' } }
  }

  const source = input                           
  if (cleanText(source.website, 200)) {
    return { valid: false, errors: { form: 'The review could not be submitted.' } }
  }

  const fullName = cleanText(source.fullName, 80)
  const email = cleanText(source.email, 160).toLowerCase()
  const category = cleanText(source.category, 60)                  
  const productOrService = cleanText(source.productOrService, 140)
  const title = cleanText(source.title, 120)
  const review = cleanText(source.review, 2000)
  const orderReference = cleanText(source.orderReference, 100)
  const rating = Number(source.rating)
  const errors                         = {}

  if (fullName.length < 2) errors.fullName = 'Please enter your full name.'
  if (!emailPattern.test(email)) errors.email = 'Please enter a valid email address.'
  if (!categoryValues.has(category)) errors.category = 'Please select a service category.'
  if (productOrService.length < 2) {
    errors.productOrService = 'Please enter the product or service you used.'
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.rating = 'Please select a star rating.'
  }
  if (title.length < 5) errors.title = 'Please enter a review title of at least 5 characters.'

  const reviewWords = review.split(/\s+/).filter(Boolean)
  const uniqueWords = new Set(reviewWords.map((word) => word.toLowerCase()))
  if (review.length < 20 || reviewWords.length < 5 || uniqueWords.size < 4) {
    errors.review = 'Please share a meaningful review of at least 20 characters.'
  }
  if ((review.match(/https?:\/\/|www\./gi) ?? []).length > 2 || /(.)\1{11,}/i.test(review)) {
    errors.review = 'Please remove repeated characters or excessive links from your review.'
  }
  if (source.consent !== true) {
    errors.consent = 'Please confirm that this review reflects your genuine experience.'
  }

  if (Object.keys(errors).length) return { valid: false, errors }

  return {
    valid: true,
    data: {
      fullName,
      email,
      category,
      productOrService,
      rating,
      title,
      review,
      orderReference: orderReference || undefined,
      consent: true,
    },
  }
}
