import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'

const secretMatches = (given: string | null, expected: string) => {
  const a = Buffer.from(given ?? '')
  const b = Buffer.from(expected)
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b)
}

/**
 * Called by the API after the admin changes a product, so the storefront drops
 * its cached catalogue and pages. Authorised with the shared `REVALIDATE_SECRET`
 * header `x-revalidate-secret`.
 */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET
  if (!secret || !secretMatches(request.headers.get('x-revalidate-secret'), secret)) {
    return NextResponse.json({ revalidated: false }, { status: 401 })
  }
  // `expire: 0` drops the cached catalogue right away instead of giving it a new lifetime.
  revalidateTag('catalogue', { expire: 0 })
  revalidatePath('/', 'layout')
  return NextResponse.json({ revalidated: true, now: Date.now() })
}
