const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

/** Weber order number, e.g. WBR-8F3K2Q */
export function generateOrderNumber() {
  let out = ''
  for (let i = 0; i < 6; i++) out += CHARS[Math.floor(Math.random() * CHARS.length)]
  return `WBR-${out}`
}
