/** Storefront paths ("/assets/…") become absolute; uploaded pictures already are URLs. */
export const storeLink = (storeUrl: string, path: string) =>
  /^https?:\/\//.test(path) ? path : `${storeUrl.replace(/\/+$/, '')}${path}`

/**
 * wa.me link for a phone number. Numbers typed in Pakistani local format
 * (03xx…) are read as +92 3xx…, as the store's own support number is.
 * null when it is not a usable number.
 */
export const whatsappHref = (phone: string) => {
  let digits = phone.replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  else if (digits.startsWith('0')) digits = `92${digits.slice(1)}`
  return /^\d{9,15}$/.test(digits) ? `https://wa.me/${digits}` : null
}
