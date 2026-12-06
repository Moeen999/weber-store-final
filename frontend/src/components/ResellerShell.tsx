import type { ReactNode } from 'react'
import Link from 'next/link'
import Image from 'next/image'

export function ResellerShell({
  children,
  compact = false,
}: {
  children: ReactNode
  compact?: boolean
}) {
  return (
    <main className="reseller-page">
      <div className={`reseller-shell ${compact ? 'reseller-shell-compact' : ''}`}>
        <Link className="reseller-back" href="/" aria-label="Back to Weber Store">
          ←
        </Link>
        <Link className="reseller-page-logo" href="/">
          <Image
            src="/assets/weber-logo-original.webp"
            alt="Weber Store"
            width={180}
            height={48}
            priority
            unoptimized
          />
        </Link>
        {children}
      </div>
    </main>
  )
}
