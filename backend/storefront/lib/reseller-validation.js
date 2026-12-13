// Generated from frontend/src/lib/reseller-validation.ts by `npm run sync:storefront` — edit the storefront's file, not this one.
// SHARED MODULE — also imported by backend/ (Node type-stripping + backend/src/config/ts-hooks.mjs).
// Keep it dependency-free apart from other @/lib or @/data modules.
                                 
                  
                      
               
                     
                        
                 
                  
                         
                  
                            
                      
                               
                              
                                
                        
 

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phonePattern = /^\+?[0-9][0-9\s()-]{7,18}$/
const businessTypes = [
  'Digital Products Reseller',
  'Online Store Owner',
  'Freelancer',
  'Agency',
  'Other',
]
const expectedVolumes = ['5–20 units', '21–50 units', '51–100 units', '100+ units']
const productCategories = [
  'AI & Development',
  'Career & Professional',
  'Design & Creative',
  'Entertainment',
  'Gaming',
  'Marketing',
  'Office & Productivity',
  'Privacy & Security',
  'Social Media',
  'Streaming',
  'Utilities',
  'Video Editing',
  'VPN',
  'Writing & Research',
]

export function normalizeHttpUrl(value         ) {
  const input = String(value ?? '').trim()
  if (!input) return ''
  const explicitScheme = /^[a-z][a-z0-9+.-]*:/i.test(input)
  if (explicitScheme && !/^https?:\/\//i.test(input)) {
    throw new Error('Only HTTP and HTTPS links are allowed.')
  }
  const candidate = /^https?:\/\//i.test(input) ? input : `https://${input}`
  let parsed     
  try {
    parsed = new URL(candidate)
  } catch {
    throw new Error('Enter a valid website link.')
  }
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) {
    throw new Error('Enter a safe website link without credentials.')
  }
  const labels = parsed.hostname.toLowerCase().split('.')
  if (
    labels.length < 2 ||
    labels.some(
      (label) =>
        !label ||
        label.length > 63 ||
        label.startsWith('-') ||
        label.endsWith('-') ||
        !/^[a-z0-9-]+$/i.test(label),
    )
  ) {
    throw new Error('Enter a valid domain name.')
  }
  return parsed.toString()
}

export function validateRegistration(value         ) {
  const data = (value && typeof value === 'object' ? value : {})                              
  const errors                         = {}
  const required                              = [
    'fullName',
    'businessName',
    'email',
    'phoneNumber',
    'whatsappNumber',
    'country',
    'password',
    'confirmPassword',
    'businessType',
    'expectedMonthlyVolume',
  ]
  required.forEach((field) => {
    if (!String(data[field] ?? '').trim()) errors[field] = 'This field is required.'
  })
  if (data.email && !emailPattern.test(data.email)) errors.email = 'Enter a valid email address.'
  if (data.phoneNumber && !phonePattern.test(data.phoneNumber))
    errors.phoneNumber = 'Enter a valid phone number.'
  if (data.whatsappNumber && !phonePattern.test(data.whatsappNumber))
    errors.whatsappNumber = 'Enter a valid WhatsApp number.'
  let website = ''
  try {
    website = normalizeHttpUrl(data.website)
  } catch (error) {
    errors.website = error instanceof Error ? error.message : 'Enter a valid website link.'
  }
  const submittedSocialLinks = Array.isArray(data.socialMediaLinks)
    ? data.socialMediaLinks.filter((link) => String(link ?? '').trim())
    : []
  const socialMediaLinks           = []
  if (submittedSocialLinks.length > 10) {
    errors.socialMediaLinks = 'Add no more than 10 social media links.'
  } else {
    for (const link of submittedSocialLinks) {
      try {
        socialMediaLinks.push(normalizeHttpUrl(link))
      } catch (error) {
        errors.socialMediaLinks =
          error instanceof Error ? error.message : 'Enter valid social media links.'
        break
      }
    }
  }
  if (data.password && !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(data.password)) {
    errors.password = 'Use at least 8 characters with uppercase, lowercase, and a number.'
  }
  if (data.password !== data.confirmPassword) errors.confirmPassword = 'Passwords do not match.'
  if (data.businessType && !businessTypes.includes(data.businessType)) {
    errors.businessType = 'Select a valid business type.'
  }
  if (data.expectedMonthlyVolume && !expectedVolumes.includes(data.expectedMonthlyVolume)) {
    errors.expectedMonthlyVolume = 'Select a valid expected order volume.'
  }
  if (!data.termsAccepted) errors.termsAccepted = 'You must accept the reseller terms.'
  if (!Array.isArray(data.productsInterested) || !data.productsInterested.length) {
    errors.productsInterested = 'Select at least one product category.'
  } else if (data.productsInterested.some((category) => !productCategories.includes(category))) {
    errors.productsInterested = 'Select valid product categories.'
  }
  return {
    data: {
      ...(data                     ),
      website,
      socialMediaLinks,
    },
    errors,
    valid: Object.keys(errors).length === 0,
  }
}
