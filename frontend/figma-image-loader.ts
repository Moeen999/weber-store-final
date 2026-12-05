'use client'

// Serves every storefront image at its original URL. The Figma template's
// loader behaved the same way, apart from resizing CMS-hosted files — and that
// CMS is no longer part of the project.
export default function imageLoader({ src }: { src: string }): string {
  return src
}
