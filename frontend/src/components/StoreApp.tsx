'use client'

import { FormEvent, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import dynamic from 'next/dynamic'

export type Page =
  | 'home'
  | 'catalogue'
  | 'services'
  | 'development'
  | 'reviews'
  | 'process'
  | 'about'
  | 'story'
  | 'contact'
  | 'bulk'
  | 'track'
  | 'guide'
  | 'privacy'
  | 'checkout'
  | 'payment'
  | 'paymentSuccess'
type Currency = 'USD' | 'PKR'
type ResellerSession = {
  fullName: string
  businessName: string
  email: string
  resellerId: string
  accountStatus: string
}
const WHATSAPP_URL =
  'https://wa.me/923098367805?text=Hello%20Weber%20Store%21%20I%20need%20assistance%20with%20your%20products%20or%20services.'
const EMAIL_URL =
  'mailto:weberzstore@gmail.com?subject=Customer%20Inquiry%20%E2%80%94%20Weber%20Store'
const LINKEDIN_URL = 'https://www.linkedin.com/company/weberstore'
const INSTAGRAM_URL = 'https://www.instagram.com/weberzstore?exln=OXcweGo5bmZ0Y3lv&utm_source=qr'
const FACEBOOK_URL =
  'https://m.facebook.com/profile.php?id=61573836122371&mibextid=wwXIfr&mibextid=wwXIfr'
const X_URL = 'https://x.com/weberzstore'

import {
  allProducts,
  catalogueProducts,
  categories,
  topPicks,
  type Product,
} from '@/data/catalogue'
import {
  catalogueListings,
  getCatalogueApplication,
  matchesCatalogueSearch,
  type CatalogueApplicationGroup,
  type CatalogueListing,
} from '@/data/catalogue-groups'
import { getProductImage } from '@/data/product-images'
import type { ProductDetails } from '@/data/product-details'
import { applyLiveCatalogue, type CataloguePayload } from '@/lib/catalogue-live'
import {
  buildResellerBulkWhatsAppUrl,
  calculateResellerLine,
  isActiveReseller,
  RESELLER_BULK_MIN_QUANTITY,
} from '@/lib/reseller-pricing'
import ReviewPreview from '@/components/ReviewPreview'

// Pages other than the storefront itself live in their own files, so the first
// screen neither downloads nor parses them. They still render on the server.
const loadPaymentFlow = () => import('@/components/PaymentFlow')
const loadDevelopmentPage = () => import('@/components/DevelopmentPage')
const loadOurStoryPage = () => import('@/components/OurStoryPage')
const loadCustomerReviewsPage = () => import('@/components/CustomerReviewsPage')
const loadPrivacyPolicyPage = () => import('@/components/PrivacyPolicyPage')

const CheckoutFlow = dynamic(() => loadPaymentFlow().then((module) => module.CheckoutFlow))
const PaymentFlow = dynamic(() => loadPaymentFlow().then((module) => module.PaymentFlow))
const PaymentSuccessFlow = dynamic(() =>
  loadPaymentFlow().then((module) => module.PaymentSuccessFlow),
)
const DevelopmentPage = dynamic(() => loadDevelopmentPage())
const OurStoryPage = dynamic(() => loadOurStoryPage())
const CustomerReviewsPage = dynamic(() => loadCustomerReviewsPage())
const PrivacyPolicyPage = dynamic(() => loadPrivacyPolicyPage())

/** The file each of those pages is kept in. */
const pageChunk: Partial<Record<Page, () => Promise<unknown>>> = {
  checkout: loadPaymentFlow,
  payment: loadPaymentFlow,
  paymentSuccess: loadPaymentFlow,
  development: loadDevelopmentPage,
  story: loadOurStoryPage,
  reviews: loadCustomerReviewsPage,
  privacy: loadPrivacyPolicyPage,
}

const warmedPages = new Set<Page>()
function warmPage(page: Page) {
  if (warmedPages.has(page)) return
  warmedPages.add(page)
  void pageChunk[page]?.()?.catch(() => {})
}

/**
 * The page the visitor arrived on asks for its file during the very first render,
 * i.e. before hydration reaches it. Every other page is fetched as soon as the
 * visitor shows intent (hover, scroll, key, touch), which keeps navigation
 * instant without adding anything to the first screen's work.
 */
function useWarmPageChunks(initialPage: Page) {
  warmPage(initialPage)
  useEffect(() => {
    let done = false
    const onPointerOver = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest('a, button, [role="button"]')) warm()
    }
    const listeners: [string, EventListener][] = [
      ['pointerover', onPointerOver as EventListener],
      ['scroll', warm],
      ['touchstart', warm],
      ['keydown', warm],
    ]
    function warm() {
      if (done) return
      done = true
      for (const load of [loadPaymentFlow, loadDevelopmentPage, loadOurStoryPage, loadCustomerReviewsPage, loadPrivacyPolicyPage]) {
        void load().catch(() => {})
      }
      for (const [type, listener] of listeners) window.removeEventListener(type, listener)
    }
    for (const [type, listener] of listeners) window.addEventListener(type, listener, { passive: true })
    return () => {
      for (const [type, listener] of listeners) window.removeEventListener(type, listener)
    }
  }, [])
}
function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    menu: (
      <>
        <path d="M7 8h10M7 12h10M7 16h10" />
      </>
    ),
    cart: (
      <>
        <path d="M3 4h2l2.3 10.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.5L21 7H6" />
        <circle cx="10" cy="20" r="1" />
        <circle cx="18" cy="20" r="1" />
      </>
    ),
    arrow: (
      <>
        <path d="M5 12h14M14 7l5 5-5 5" />
      </>
    ),
    chevron: <path d="m7 10 5 5 5-5" />,
    close: (
      <>
        <path d="m6 6 12 12M18 6 6 18" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    shield: <path d="M12 3 5 6v5c0 4.8 2.9 8 7 10 4.1-2 7-5.2 7-10V6l-7-3Zm-3 9 2 2 4-4" />,
    star: <path d="m12 3 2.7 5.6L21 9.5l-4.5 4.3 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.5l6.3-.9L12 3Z" />,
    bolt: <path d="m13 2-8 12h7l-1 8 8-12h-7l1-8Z" />,
    support: (
      <>
        <path d="M4 13v-2a8 8 0 0 1 16 0v2" />
        <path d="M4 13h3v6H5a2 2 0 0 1-2-2v-2a2 2 0 0 1 1-2Zm16 0h-3v6h2a2 2 0 0 0 2-2v-2a2 2 0 0 0-1-2ZM17 19c-1 2-3 2-5 2" />
      </>
    ),
    layers: (
      <>
        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
        <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
      </>
    ),
    globe: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
      </>
    ),
    whatsapp: (
      <>
        <path d="M20.5 11.6a8.4 8.4 0 0 1-12.4 7.3L4 20l1.1-4a8.4 8.4 0 1 1 15.4-4.4Z" />
        <path d="M9 8.2c.2-.4.4-.4.7-.4h.4c.2 0 .4.1.5.4l.7 1.7c.1.3 0 .5-.2.7l-.6.7c-.2.2-.1.4 0 .6.6 1 1.4 1.8 2.5 2.3.2.1.4.1.6-.1l.7-.9c.2-.2.4-.3.7-.2l1.8.9c.3.1.4.3.4.5 0 .3-.2 1.4-.9 1.9-.5.4-1.2.6-2 .4-1.2-.3-2.6-.9-4.1-2.2-1.2-1.1-2-2.4-2.3-3.3-.4-1.2 0-2.4.4-2.9.2-.1.4-.1.7-.1Z" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    plus: (
      <>
        <path d="M12 5v14M5 12h14" />
      </>
    ),
    minus: <path d="M5 12h14" />,
    trash: (
      <>
        <path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14M10 11v6M14 11v6" />
      </>
    ),
    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m4 7 8 6 8-6" />
      </>
    ),
    instagram: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r=".7" fill="currentColor" />
      </>
    ),
    linkedin: (
      <>
        <path d="M6 9v11M6 5v.1M10 20V9h4v2c1-2 6-3 6 3v6" />
      </>
    ),
    facebook: <path d="M14 8h4V3h-4c-3.3 0-6 2.7-6 6v3H4v5h4v4h5v-4h4l1-5h-5V9c0-.6.4-1 1-1Z" />,
    x: (
      <path d="M4 4h4.8l3.8 5.1L17 4h3l-6 7.2L20.5 20h-4.8l-4.2-5.6L6.8 20h-3l6.3-7.6L4 4Zm3.3 2 9.4 12h.8L8.1 6h-.8Z" />
    ),
    book: (
      <>
        <path d="M4 5.5A3.5 3.5 0 0 1 7.5 2H11v17H7.5A3.5 3.5 0 0 0 4 22V5.5Z" />
        <path d="M20 5.5A3.5 3.5 0 0 0 16.5 2H13v17h3.5A3.5 3.5 0 0 1 20 22V5.5Z" />
      </>
    ),
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

function Logo({ onClick, inverted = false }: { onClick?: () => void; inverted?: boolean }) {
  const image = (
    <Image
      src={inverted ? '/assets/weber-logo-white.webp' : '/assets/weber-logo-original.webp'}
      alt="WEBER"
      width={210}
      height={inverted ? 30 : 40}
      priority={!inverted}
      unoptimized
    />
  )
  if (!onClick) {
    return (
      <span className={`logo ${inverted ? 'logo-inverted' : ''}`} aria-hidden="true">
        {image}
      </span>
    )
  }
  return (
    <button
      className={`logo ${inverted ? 'logo-inverted' : ''}`}
      onClick={onClick}
      aria-label="WEBER Store home"
    >
      {image}
    </button>
  )
}

function Button({
  children,
  variant = 'dark',
  onClick,
  type = 'button',
}: {
  children: ReactNode
  variant?: 'dark' | 'light' | 'outline'
  onClick?: () => void
  type?: 'button' | 'submit'
}) {
  return (
    <button type={type} className={`button button-${variant}`} onClick={onClick}>
      {children}
      <Icon name="arrow" size={17} />
    </button>
  )
}

function BackButton({ onClick, className = '' }: { onClick: () => void; className?: string }) {
  return (
    <button
      className={`back-button ${className}`}
      onClick={onClick}
      aria-label="Back to previous page"
    >
      <Icon name="arrow" size={19} />
    </button>
  )
}

function ProductVisual({ product, compact = false }: { product: Product; compact?: boolean }) {
  const uploadedImage = getProductImage(product)
  if (uploadedImage) {
    return (
      <div
        className={`product-visual visual-${product.visual} product-visual-uploaded ${compact ? 'visual-compact' : ''}`}
      >
        <Image
          className="product-uploaded-image"
          src={uploadedImage.src}
          alt={uploadedImage.alt}
          fill
          sizes={compact ? '96px' : '(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 25vw'}
          unoptimized
        />
      </div>
    )
  }

  return (
    <div className={`product-visual product-image-placeholder ${compact ? 'visual-compact' : ''}`}>
      <Icon name="plus" size={18} />
      <span>Add Image</span>
    </div>
  )
}

function ProductCard({
  product,
  currency,
  onAdd,
  onView,
}: {
  product: Product
  currency: Currency
  onAdd: () => void
  onView: () => void
}) {
  const isCatalogueProduct = Boolean(product.duration)
  const usd = (value: number) =>
    `$${value.toLocaleString('en-US', { minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 })}`
  const displayPrice = (value: number) =>
    currency === 'USD' ? usd(value) : `Rs. ${(value * 280).toLocaleString('en-US')}`
  const amount = displayPrice(product.price)
  return (
    <article className={`product-card ${isCatalogueProduct ? 'catalogue-product-card' : ''}`}>
      <button className="product-image-button" onClick={onView} aria-label={`View ${product.name}`}>
        <ProductVisual product={product} />
      </button>
      <div className="product-meta">
        <span>{product.name === 'Autodesk All Apps' ? 'engniering & designing' : product.category}</span>
        <span className={product.badge ? 'product-badge' : ''}>{product.badge ?? product.tag}</span>
      </div>
      <h3>{product.name}</h3>
      {isCatalogueProduct ? (
        <>
          <p className="product-plan-line">
            {product.brand} <span>•</span> {product.duration}
          </p>
          <div className="product-facts">
            {product.rating !== undefined && (
              <span>
                <Icon name="star" size={12} /> {product.rating}
                {product.reviews !== undefined && ` (${product.reviews})`}
              </span>
            )}
            {product.delivery && <span>Delivery: {product.delivery}</span>}
          </div>
        </>
      ) : (
        <p>{product.description}</p>
      )}
      <div className="product-bottom">
        <div className="product-price">
          <strong>{amount}</strong>
          {product.originalPrice !== undefined && <del>{displayPrice(product.originalPrice)}</del>}
        </div>
        <button
          className="round-button"
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            onAdd()
          }}
          aria-label={`Add ${product.name} to cart`}
        >
          <Icon name="plus" size={18} />
        </button>
      </div>
      <button className="text-link" onClick={onView}>
        View product <Icon name="arrow" size={15} />
      </button>
    </article>
  )
}

// Derived while rendering — the top picks come from the live catalogue.
const linkedInCareerTopPickOptions = () =>
  topPicks.filter(({ product }) => product.id === 101 || product.id === 102).map(({ product }) => product)

const linkedInCareerTopPick = (options: Product[]): Product => ({
  ...options[0],
  name: 'LinkedIn Premium Career',
  price: Math.min(...options.map((product) => product.price)),
  originalPrice: undefined,
  delivery: undefined,
  badge: '2 Options',
})

function TopPickVariantCard({
  product,
  variants,
  currency,
  onAdd,
  onView,
}: {
  product: Product
  variants: Product[]
  currency: Currency
  onAdd: (id: number) => void
  onView: () => void
}) {
  const [planPickerOpen, setPlanPickerOpen] = useState(false)
  const displayPrice = (value: number) =>
    currency === 'USD'
      ? `$${value.toLocaleString('en-US', {
          minimumFractionDigits: value % 1 ? 2 : 0,
          maximumFractionDigits: 2,
        })}`
      : `Rs. ${(value * 280).toLocaleString('en-US')}`

  return (
    <article className="product-card catalogue-product-card application-card">
      <button className="product-image-button" onClick={onView} aria-label={`View ${product.name}`}>
        <ProductVisual product={product} />
      </button>
      <div className="product-meta">
        <span>{product.category}</span>
        <span className="product-badge">{product.badge}</span>
      </div>
      <h3>{product.name}</h3>
      <p className="product-plan-line">
        {product.brand} <span>•</span> {product.duration}
      </p>
      <div className="product-facts">
        <span>
          <Icon name="star" size={12} /> {product.rating}
          {product.reviews !== undefined && ` (${product.reviews})`}
        </span>
        <span>{variants.length} purchase options</span>
      </div>
      <div className="product-bottom">
        <div className="product-price">
          <small>From</small>
          <strong>{displayPrice(product.price)}</strong>
        </div>
        <button
          className="round-button"
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            setPlanPickerOpen((open) => !open)
          }}
          aria-label={`Choose a ${product.name} option to add to cart`}
          aria-expanded={planPickerOpen}
        >
          <Icon name="plus" size={18} />
        </button>
      </div>
      {planPickerOpen && (
        <div
          className="application-plan-picker"
          role="dialog"
          aria-label={`Choose a ${product.name} purchase option`}
          onClick={(event) => event.stopPropagation()}
        >
          <div className="application-plan-picker-head">
            <div>
              <span>CHOOSE AN OPTION</span>
              <b>{product.name}</b>
            </div>
            <button
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                setPlanPickerOpen(false)
              }}
              aria-label="Close option selection"
            >
              <Icon name="close" size={15} />
            </button>
          </div>
          <div className="application-plan-options">
            {variants.map((variant) => (
              <button
                key={variant.id}
                onClick={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  onAdd(variant.id)
                  setPlanPickerOpen(false)
                }}
                aria-label={`Add ${variant.name}, ${variant.duration}, to cart`}
              >
                <span>
                  <b>{variant.name}</b>
                  <small>
                    {variant.duration} • {variant.delivery}
                  </small>
                </span>
                <strong>{displayPrice(variant.price)}</strong>
              </button>
            ))}
          </div>
        </div>
      )}
      <button className="text-link" onClick={onView}>
        View product <Icon name="arrow" size={15} />
      </button>
    </article>
  )
}

function ApplicationCard({
  application,
  currency,
  onAdd,
}: {
  application: CatalogueApplicationGroup
  currency: Currency
  onAdd: (id: number) => void
}) {
  const [planPickerOpen, setPlanPickerOpen] = useState(false)
  const displayPrice = (value: number) =>
    currency === 'USD'
      ? `$${value.toLocaleString('en-US', {
          minimumFractionDigits: value % 1 ? 2 : 0,
          maximumFractionDigits: 2,
        })}`
      : `Rs. ${(value * 280).toLocaleString('en-US')}`
  const planLabel = `${application.products.length} ${application.itemLabel} Available`
  const openApplication = () => {
    window.location.href = `/catalogue/${application.slug}`
  }

  return (
    <article className="product-card catalogue-product-card application-card">
      <button
        className="product-image-button"
        onClick={openApplication}
        aria-label={`Explore ${application.name} plans`}
      >
        <ProductVisual product={application.representativeProduct} />
      </button>
      <div className="product-meta">
        <span>{application.category}</span>
        <span className="product-badge">{planLabel}</span>
      </div>
      <h3>{application.name}</h3>
      <p className="product-plan-line">{application.cardDescription ?? planLabel}</p>
      <div className="product-facts">
        {application.rating > 0 && (
          <span>
            <Icon name="star" size={12} /> {application.rating}
          </span>
        )}
        <span>Multiple options</span>
      </div>
      <div className="product-bottom">
        <div className="product-price">
          <small>Starting from</small>
          <strong>{displayPrice(application.startingPrice)}</strong>
        </div>
        <button
          className="round-button"
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            setPlanPickerOpen((open) => !open)
          }}
          aria-label={`Choose a ${application.name} plan to add to cart`}
          aria-expanded={planPickerOpen}
        >
          <Icon name="plus" size={18} />
        </button>
      </div>
      {planPickerOpen && (
        <div
          className="application-plan-picker"
          role="dialog"
          aria-label={`Choose a ${application.name} plan`}
          onClick={(event) => event.stopPropagation()}
        >
          <div className="application-plan-picker-head">
            <div>
              <span>CHOOSE A PLAN</span>
              <b>{application.name}</b>
            </div>
            <button
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                setPlanPickerOpen(false)
              }}
              aria-label="Close plan selection"
            >
              <Icon name="close" size={15} />
            </button>
          </div>
          <div className="application-plan-options">
            {application.products.map((product) => (
              <button
                key={product.id}
                onClick={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  onAdd(product.id)
                  setPlanPickerOpen(false)
                }}
                aria-label={`Add ${product.name}, ${product.duration}, to cart`}
              >
                <span>
                  <b>{product.name}</b>
                  <small>{product.duration}</small>
                </span>
                <strong>{displayPrice(product.price)}</strong>
              </button>
            ))}
          </div>
        </div>
      )}
      <button className="text-link" onClick={openApplication}>
        Explore More <Icon name="arrow" size={15} />
      </button>
    </article>
  )
}

function SectionHead({
  eyebrow,
  title,
  copy,
  action,
}: {
  eyebrow: string
  title: string
  copy?: string
  action?: ReactNode
}) {
  return (
    <div className="section-head">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {copy && <p>{copy}</p>}
      </div>
      {action}
    </div>
  )
}

function Header({
  page,
  go,
  cartCount,
  openCart,
  currency,
  setCurrency,
  reseller,
}: {
  page: Page
  go: (p: Page) => void
  cartCount: number
  openCart: () => void
  currency: Currency
  setCurrency: (c: Currency) => void
  reseller: ResellerSession | null
}) {
  const [menu, setMenu] = useState(false)
  const [mobile, setMobile] = useState(false)
  const [currencyOpen, setCurrencyOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const closeMenus = () => {
      setMenu(false)
      setMobile(false)
      setCurrencyOpen(false)
      setAccountOpen(false)
    }
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) closeMenus()
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMenus()
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])
  const nav: [string, Page | 'reseller'][] = [
    ['Home', 'home'],
    ['Services', 'services'],
    ['Reseller Program', 'reseller'],
    ['About Us', 'story'],
    ['Contact Us', 'contact'],
  ]
  const openResellerProgram = () => {
    setMobile(false)
    window.location.href = '/reseller/apply'
  }
  return (
    <header className="header" ref={headerRef}>
      <div className="nav-shell">
        <div className="nav-left">
          <div className="dots-wrap">
            <button
              className="icon-button"
              onClick={() => {
                setMenu(!menu)
                setCurrencyOpen(false)
                setAccountOpen(false)
              }}
              aria-label="Open quick menu"
              aria-expanded={menu}
              aria-controls="quick-navigation-menu"
            >
              <Icon name="menu" />
            </button>
            {menu && (
              <div className="dropdown quick-menu" id="quick-navigation-menu">
                <span>Discover</span>
                {[
                  ['Catalogue', 'catalogue'],
                  ['Bulk Pricing', 'bulk'],
                  ['Development', 'development'],
                  ['Our Top Picks', 'home'],
                ].map(([label, target]) => (
                  <button
                    key={label}
                    className={page === target ? 'active' : ''}
                    onClick={() => {
                      go(target as Page)
                      setMenu(false)
                    }}
                  >
                    {label}
                    <Icon name="arrow" size={15} />
                  </button>
                ))}
                <button
                  className="guide-menu-item"
                  onClick={() => {
                    go('guide')
                    setMenu(false)
                  }}
                >
                  <span>
                    <Icon name="book" size={15} />
                    Customer Guide
                  </span>
                  <Icon name="arrow" size={15} />
                </button>
                {[
                  ['Track Order', 'track'],
                  ['Process', 'process'],
                  ['Customer Reviews', 'reviews'],
                  ['Our Story', 'story'],
                ].map(([label, target]) => (
                  <button
                    key={label}
                    className={page === target ? 'active' : ''}
                    onClick={() => {
                      go(target as Page)
                      setMenu(false)
                    }}
                  >
                    {label}
                    <Icon name="arrow" size={15} />
                  </button>
                ))}
              </div>
            )}
          </div>
          <Logo onClick={() => go('home')} />
        </div>
        <nav className="desktop-nav">
          {nav.map(([label, target]) => (
            <button
              key={target}
              className={page === target ? 'active' : ''}
              onClick={() => (target === 'reseller' ? openResellerProgram() : go(target))}
            >
              {target === 'reseller' ? 'Reseller' : label}
            </button>
          ))}
        </nav>
        <div className="nav-actions">
          {reseller && (
            <div className="reseller-account-wrap">
              <button
                className="reseller-indicator"
                onClick={() => {
                  setAccountOpen(!accountOpen)
                  setMenu(false)
                  setCurrencyOpen(false)
                }}
                aria-expanded={accountOpen}
                aria-controls="reseller-account-menu"
              >
                <span />
                Active Reseller
              </button>
              {accountOpen && (
                <div className="dropdown reseller-account-menu" id="reseller-account-menu">
                  <strong>{reseller.businessName}</strong>
                  <small>{reseller.resellerId}</small>
                  <a href="/reseller/account">My Reseller Profile</a>
                  <a href="/reseller/account#orders">Order History</a>
                  <a href="/reseller/account#reorders">Quick Reorders</a>
                  <a href="/reseller/account#settings">Account Settings</a>
                  <a href={WHATSAPP_URL} target="_blank" rel="noreferrer">
                    Priority Support
                  </a>
                  <button
                    onClick={async () => {
                      await fetch('/api/reseller/logout', { method: 'POST' })
                      window.location.href = '/'
                    }}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          )}
          <div className="currency-wrap">
            <button
              className="currency-button"
              onClick={() => {
                setCurrencyOpen(!currencyOpen)
                setMenu(false)
                setAccountOpen(false)
              }}
              aria-expanded={currencyOpen}
              aria-controls="currency-menu"
            >
              {currency}
              <Icon name="chevron" size={15} />
            </button>
            {currencyOpen && (
              <div className="dropdown currency-menu" id="currency-menu">
                {(['USD', 'PKR'] as Currency[]).map((c) => (
                  <button
                    className={currency === c ? 'selected' : ''}
                    key={c}
                    onClick={() => {
                      setCurrency(c)
                      window.localStorage.setItem('weber-store-currency', c)
                      setCurrencyOpen(false)
                      if (!window.location.pathname.startsWith('/catalogue/')) go('catalogue')
                    }}
                  >
                    {c}
                    <span>{c === 'USD' ? '$' : 'Rs'}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            className="icon-button cart-button"
            onClick={openCart}
            aria-label={`Cart with ${cartCount} items`}
          >
            <Icon name="cart" />
            <span>{cartCount}</span>
          </button>
          <button
            className="mobile-toggle icon-button"
            onClick={() => {
              setMobile(!mobile)
              setMenu(false)
              setCurrencyOpen(false)
              setAccountOpen(false)
            }}
            aria-label="Toggle navigation"
            aria-expanded={mobile}
            aria-controls="mobile-navigation"
          >
            <Icon name={mobile ? 'close' : 'menu'} />
          </button>
        </div>
      </div>
      {mobile && (
        <nav className="mobile-nav" id="mobile-navigation" aria-label="Mobile navigation">
          <button
            className={page === 'development' ? 'active' : ''}
            onClick={() => {
              go('development')
              setMobile(false)
            }}
          >
            Development
            <Icon name="arrow" size={16} />
          </button>
          <button
            className={page === 'reviews' ? 'active' : ''}
            onClick={() => {
              go('reviews')
              setMobile(false)
            }}
          >
            Customer Reviews
            <Icon name="arrow" size={16} />
          </button>
          {nav.map(([label, target]) => (
            <button
              key={target}
              onClick={() => {
                if (target === 'reseller') openResellerProgram()
                else {
                  go(target)
                  setMobile(false)
                }
              }}
            >
              {label}
              <Icon name="arrow" size={16} />
            </button>
          ))}
          <button
            onClick={() => {
              go('catalogue')
              setMobile(false)
            }}
          >
            Catalogue
            <Icon name="arrow" size={16} />
          </button>
        </nav>
      )}
    </header>
  )
}

function Hero({ go }: { go: (p: Page) => void }) {
  return (
    <section className="hero page-shell">
      <div className="hero-copy">
        <span className="eyebrow">
          <span className="eyebrow-dot" />
          Your trusted digital marketplace
        </span>
        <h1 className="hero-two-line">
          <span>Where quality</span>
          <span>
            meets <em>Affordability.</em>
          </span>
        </h1>
        <p>
          Discover powerful AI tools, premium subscriptions, professional software, and digital
          solution all in one trusted marketplace.
        </p>
        <div className="hero-actions">
          <Button onClick={() => go('catalogue')}>Explore catalogue</Button>
          <Button variant="outline" onClick={() => go('process')}>
            How it works
          </Button>
        </div>
        <div className="hero-trust">
          <span>
            <Icon name="check" size={15} />
            Quality
          </span>
          <span>
            <Icon name="check" size={15} />
            Security
          </span>
          <span>
            <Icon name="check" size={15} />
            Reliability
          </span>
        </div>
      </div>
      <div className="hero-art" aria-label="Digital product showcase">
        <div className="hero-glow" />
        <div className="float-card card-back">
          <span>SMARTER TOOLS</span>
          <b>Built for what’s next.</b>
          <div className="mini-bars">
            <i />
            <i />
            <i />
          </div>
        </div>
        <div className="float-card card-main">
          <div className="card-top">
            <Logo />
            <span>01 / 24</span>
          </div>
          <div className="hero-brand-cards" aria-label="CapCut Pro and LinkedIn Premium">
            <div className="hero-brand-card">
              <span role="img" aria-label="CapCut logo">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 4.5h18v3H3v-3Zm0 12h18v3H3v-3Zm1-9h4.8L21 14.8v1.7h-4.8L4 9.2V7.5Zm12.2 0H21v1.7L8.8 16.5H4v-1.7l12.2-7.3Z" />
                </svg>
              </span>
              <div>
                <small>CAPCUT PRO</small>
                <b>Creative Editing</b>
              </div>
            </div>
            <div className="hero-brand-card">
              <span role="img" aria-label="LinkedIn logo">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM6.82 20.45H3.86V9h2.96v11.45ZM20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28Z" />
                </svg>
              </span>
              <div>
                <small>LINKEDIN PREMIUM</small>
                <b>Professional Growth</b>
              </div>
            </div>
            <div className="hero-brand-card">
              <span role="img" aria-label="Adobe logo">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 3h7L3 21V3Zm11 0h7v18L14 3Zm-2.1 8L16 21h-4.1l-1.5-4H7.8l1.5-4h1.8l.8-2Z" />
                </svg>
              </span>
              <div>
                <small>ADOBE CREATIVE CLOUD</small>
                <b>Creative Suite</b>
              </div>
            </div>
          </div>
          <div className="card-caption">
            <small>PREMIUM ACCESS</small>
            <b>
              One store.
              <br />
              Endless potential.
            </b>
          </div>
        </div>
        <div className="float-pill">
          <span>
            <Icon name="shield" size={17} />
          </span>
          <div>
            <small>PROTECTED</small>
            <b>Secure access</b>
          </div>
        </div>
        <div className="hero-product-chip chip-ai">
          <span>AI</span>
          <div>
            <small>INTELLIGENCE</small>
            <b>Workspace Pro</b>
          </div>
        </div>
        <div className="hero-product-chip chip-secure">
          <span>
            <Icon name="shield" size={18} />
          </span>
          <div>
            <small>PRIVACY</small>
            <b>Secure VPN+</b>
          </div>
        </div>
        <div className="shape shape-one" />
        <div className="shape shape-two" />
      </div>
    </section>
  )
}

function DigitalEcosystem() {
  return (
    <div
      className="ecosystem-stage"
      aria-label="WEBER digital product ecosystem"
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect()
        const x = (event.clientX - rect.left) / rect.width - 0.5
        const y = (event.clientY - rect.top) / rect.height - 0.5
        event.currentTarget.style.setProperty('--tilt-x', `${y * -7}deg`)
        event.currentTarget.style.setProperty('--tilt-y', `${x * 7}deg`)
      }}
      onPointerLeave={(event) => {
        event.currentTarget.style.setProperty('--tilt-x', '0deg')
        event.currentTarget.style.setProperty('--tilt-y', '0deg')
      }}
    >
      <span className="ecosystem-glow" />
      <span className="ecosystem-ring ecosystem-ring-one" />
      <span className="ecosystem-ring ecosystem-ring-two" />
      <span className="ecosystem-ring ecosystem-ring-three" />
      <div className="ecosystem-core">
        <Image
          className="ecosystem-symbol"
          src="/assets/weber-symbol.webp"
          alt=""
          width={298}
          height={205}
          unoptimized
        />
      </div>
      <span className="ecosystem-product ecosystem-capcut" role="img" aria-label="CapCut">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 4.5h18v3H3v-3Zm0 12h18v3H3v-3Zm1-9h4.8L21 14.8v1.7h-4.8L4 9.2V7.5Zm12.2 0H21v1.7L8.8 16.5H4v-1.7l12.2-7.3Z" />
        </svg>
      </span>
      <span className="ecosystem-product ecosystem-linkedin" role="img" aria-label="LinkedIn">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM6.82 20.45H3.86V9h2.96v11.45ZM20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28Z" />
        </svg>
      </span>
      <span className="ecosystem-product ecosystem-adobe" role="img" aria-label="Adobe">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 3h7L3 21V3Zm11 0h7v18L14 3Zm-2.1 8L16 21h-4.1l-1.5-4H7.8l1.5-4h1.8l.8-2Z" />
        </svg>
      </span>
    </div>
  )
}

function ReviewsMarquee() {
  const reviews = [
    {
      name: 'Customer A',
      initials: 'CA',
      copy: 'The ordering experience was clear, quick, and refreshingly simple.',
    },
    {
      name: 'Customer B',
      initials: 'CB',
      copy: 'A polished marketplace concept with helpful product information.',
    },
    {
      name: 'Customer C',
      initials: 'CC',
      copy: 'Finding the right digital tool felt straightforward from start to finish.',
    },
    {
      name: 'Customer D',
      initials: 'CD',
      copy: 'The support flow is easy to understand and feels thoughtfully designed.',
    },
  ]

  return (
    <section className="reviews-section">
      <div className="page-shell reviews-heading">
        <div>
          <span className="eyebrow">Customer perspective</span>
          <h2>Designed to earn your trust.</h2>
        </div>
        <p>Sample feedback placeholders — replace with verified customer reviews when available.</p>
      </div>
      <div className="reviews-marquee" aria-label="Sample customer feedback">
        <div className="reviews-track">
          {[0, 1].map((group) => (
            <div className="reviews-group" key={group} aria-hidden={group === 1}>
              {reviews.map((review) => (
                <article className="review-card" key={`${group}-${review.initials}`}>
                  <div className="review-card-top">
                    <span>{review.initials}</span>
                    <small>SAMPLE REVIEW</small>
                  </div>
                  <blockquote>“{review.copy}”</blockquote>
                  <div className="review-author">
                    <b>{review.name}</b>
                    <span>Illustrative placeholder</span>
                  </div>
                </article>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Home({
  currency,
  add,
  view,
  go,
}: {
  currency: Currency
  add: (id: number) => void
  view: (p: Product, variants?: Product[]) => void
  go: (p: Page) => void
}) {
  const benefits = [
    ['star', 'Premium quality', 'Carefully selected tools that meet a higher standard.'],
    ['shield', 'Secure shopping', 'Protected checkout and reliable digital fulfillment.'],
    ['bolt', 'Fast delivery', 'Get access to your digital purchase without the wait.'],
    ['support', 'Human support', 'Real assistance whenever you need a little help.'],
  ]
  return (
    <>
      <Hero go={go} />
      <section className="benefit-strip page-shell">
        {benefits.map(([icon, title, copy], i) => (
          <article key={title}>
            <span className="benefit-number">0{i + 1}</span>
            <Icon name={icon} />
            <div>
              <h2>{title}</h2>
              <p>{copy}</p>
            </div>
          </article>
        ))}
      </section>
      <section className="section page-shell" id="top-picks">
        <SectionHead
          eyebrow="Curated for you"
          title="Our top picks."
          copy="Standout digital products, hand-selected for quality and everyday value."
          action={
            <button className="text-link" onClick={() => go('catalogue')}>
              View all products <Icon name="arrow" size={16} />
            </button>
          }
        />
        <div className="product-grid">
          {topPicks
            .filter(({ product }) => product.id !== 102)
            .map(({ product }) => {
              if (product.id === 101) {
                const options = linkedInCareerTopPickOptions()
                return (
                  <TopPickVariantCard
                    key="linkedin-premium-career"
                    product={linkedInCareerTopPick(options)}
                    variants={options}
                    currency={currency}
                    onAdd={add}
                    onView={() => view(linkedInCareerTopPick(options), options)}
                  />
                )
              }
              return (
                <ProductCard
                  key={product.id}
                  product={product}
                  currency={currency}
                  onAdd={() => add(product.id)}
                  onView={() => view(product)}
                />
              )
            })}
        </div>
        <div className="top-picks-explore">
          <button onClick={() => go('catalogue')}>
            Explore More Products
            <Icon name="arrow" size={17} />
          </button>
        </div>
      </section>
      <section className="category-section">
        <div className="page-shell">
          <SectionHead eyebrow="Made for every ambition" title="Explore digital solutions." />
          <div className="category-grid">
            {[
              ['AI & Development', 'Build, automate, and create', 'layers'],
              ['Productivity', 'Do more with your time', 'bolt'],
              ['Design & Creative', 'Bring better ideas to life', 'star'],
              ['Privacy & Security', 'Stay protected everywhere', 'shield'],
              ['Career & Professional', 'Move your work forward', 'globe'],
              ['Entertainment', 'More ways to unwind', 'support'],
            ].map(([title, copy, icon], i) => (
              <button key={title} onClick={() => go('catalogue')}>
                <span className="category-index">0{i + 1}</span>
                <Icon name={icon} />
                <div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
                <Icon name="arrow" />
              </button>
            ))}
          </div>
        </div>
      </section>
      <section className="home-development page-shell">
        <div className="home-development-copy">
          <span className="eyebrow">DIGITAL PRODUCTS + DEVELOPMENT</span>
          <h2>Digital Products &amp; Development Solutions — All in One Place</h2>
          <p>
            Discover premium digital subscriptions alongside professional website development,
            custom software, mobile applications, and digital solutions for your business.
          </p>
          <Button onClick={() => go('development')}>Explore Development</Button>
        </div>
        <div className="home-development-visual" aria-hidden="true">
          <span>&lt;/&gt;</span>
          <div>
            <i />
            <i />
            <i />
            <i />
          </div>
          <small>WEBER DEVELOPMENT</small>
        </div>
      </section>
      <section className="section page-shell reseller-program" id="reseller-program">
        <div className="reseller-program-head">
          <a className="eyebrow" href="/reseller/apply">
            RESELLER PROGRAM
          </a>
          <h2>Grow Your Business with Weber Store</h2>
          <p>
            Join the Weber Store Reseller Program and unlock exclusive wholesale pricing, secure
            account access, priority support and special bulk purchase opportunities.
          </p>
          <span className="reseller-supporting-line">
            Create your active reseller account immediately, explore the catalogue, and use
            automatic reseller pricing on qualifying quantities.
          </span>
        </div>
        <div className="reseller-benefit-grid">
          {[
            [
              'star',
              '10% Reseller Discount',
              'Active resellers automatically receive 10% off when purchasing 5–20 units of the same eligible product and exact subscription variant.',
            ],
            [
              'shield',
              'Secure Reseller Accounts',
              'Register with your business details and password to receive your unique reseller ID immediately—no OTP required.',
            ],
            [
              'cart',
              'Shop Directly from Our Catalogue',
              'Create an account or log in and continue directly to the Weber Store catalogue.',
            ],
            [
              'layers',
              'Exclusive Bulk Deals',
              'Planning to purchase more than 20 units of the same product? Contact our team on WhatsApp for a personalized bulk quotation.',
            ],
          ].map(([icon, title, copy]) => (
            <article key={title}>
              <span>
                <Icon name={icon} size={20} />
              </span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
        <div className="reseller-how">
          <span className="reseller-subheading">How to Become a Reseller</span>
          <div className="reseller-timeline">
            {[
              [
                '01',
                'Create Your Account',
                'Complete the reseller registration form using your business information.',
              ],
              [
                '02',
                'Receive Your Reseller ID',
                'Your secure account and unique reseller ID are created immediately.',
              ],
              [
                '03',
                'Explore the Catalogue',
                'You are signed in and taken directly to the existing Weber Store catalogue.',
              ],
              [
                '04',
                'Unlock Reseller Pricing',
                'Your active account receives eligible reseller pricing immediately.',
              ],
              [
                '05',
                'Purchase Securely',
                'Use the existing cart, checkout, and payment flow for your order.',
              ],
            ].map(([number, title, copy]) => (
              <article key={number}>
                <span>{number}</span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </div>
        <div className="reseller-pricing">
          <div className="reseller-pricing-head">
            <span className="reseller-subheading">Simple Wholesale Pricing</span>
            <p>Transparent quantity-based pricing for active reseller accounts.</p>
          </div>
          <div className="reseller-pricing-grid">
            {[
              ['1–4 Units', 'Standard product pricing applies.'],
              [
                '5–20 Units',
                'Active resellers receive an automatic 10% discount on eligible quantities of the same exact product variant.',
              ],
              [
                '21+ Units',
                'Contact Weber Store on WhatsApp for a custom bulk quotation. No automatic discount applies.',
              ],
            ].map(([tier, copy]) => (
              <article key={tier}>
                <strong>{tier}</strong>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <aside className="reseller-process-cta page-shell" aria-label="Reseller program actions">
        <span>Ready to grow with Weber Store?</span>
        <div className="reseller-program-actions">
          <a className="button button-dark" href="/reseller/apply">
            Create Reseller Account →
          </a>
          <a className="button button-outline" href="/reseller/login">
            Already Have an Account? Login →
          </a>
        </div>
        <a
          className="reseller-whatsapp-link"
          href="https://wa.me/923098367805?text=Hello%20Weber%20Store%21%20I%20need%20information%20about%20your%20Reseller%20Program."
          target="_blank"
          rel="noreferrer"
        >
          Need Help? Contact Us on WhatsApp
        </a>
      </aside>
      <section className="section page-shell process-preview">
        <SectionHead
          eyebrow="Simple by design"
          title="From discovery to delivery."
          copy="A straightforward experience from the moment you browse to the moment your product arrives."
        />
        <div className="steps">
          {[
            ['01', 'Explore products', 'Browse our carefully curated digital catalogue.'],
            ['02', 'Choose & order', 'Select your plan and check out securely.'],
            ['03', 'Receive access', 'Your digital product arrives, ready to use.'],
          ].map(([n, title, copy]) => (
            <article key={n}>
              <span>{n}</span>
              <div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="why page-shell">
        <div className="why-art">
          <DigitalEcosystem />
          <div className="why-label">
            DESIGNED FOR
            <br />
            DIGITAL PROGRESS
          </div>
        </div>
        <div className="why-copy">
          <span className="eyebrow">Why WEBER STORE</span>
          <h2>
            Premium by choice.
            <br />
            Reliable by nature.
          </h2>
          <p>
            We make premium digital tools more accessible, with a shopping experience built around
            clarity, trust, and genuinely helpful support.
          </p>
          <div className="why-list">
            {[
              ['Quality', 'Products selected with care.'],
              ['Security', 'Protected at every step.'],
              ['Reliability', 'A store you can count on.'],
            ].map(([t, c]) => (
              <div key={t}>
                <Icon name="check" size={16} />
                <span>
                  <b>{t}</b>
                  <small>{c}</small>
                </span>
              </div>
            ))}
          </div>
          <Button variant="outline" onClick={() => go('story')}>
            Our story
          </Button>
        </div>
      </section>
      <section className="quote page-shell">
        <span className="eyebrow">A better digital marketplace</span>
        <blockquote>
          “Everything you need to do your best work—curated, protected, and delivered with care.”
        </blockquote>
      </section>
      <ReviewsMarquee />
      <section className="home-customer-reviews section page-shell">
        <SectionHead
          eyebrow="GENUINE CUSTOMER FEEDBACK"
          title="What Our Customers Say"
          copy="Discover genuine feedback and experiences shared by Weber Store customers."
          action={
            <button className="text-link" onClick={() => go('reviews')}>
              View All Reviews <Icon name="arrow" size={16} />
            </button>
          }
        />
        <ReviewPreview />
      </section>
      <div className="home-finale">
        <section className="cta page-shell home-final-cta">
          <div>
            <span className="eyebrow">Your next upgrade starts here</span>
            <h2>
              Better tools.
              <br />
              Brighter possibilities.
            </h2>
          </div>
          <div>
            <p>Find the right digital tools for work, creativity, learning, and entertainment.</p>
            <Button variant="light" onClick={() => go('catalogue')}>
              Browse catalogue
            </Button>
          </div>
        </section>
      </div>
    </>
  )
}

type CatalogueUiState = {
  search: string
  category: string
  sort: string
}

function Catalogue({
  currency,
  add,
  view,
  state,
  setState,
  reseller,
}: {
  currency: Currency
  add: (id: number) => void
  view: (p: Product) => void
  state: CatalogueUiState
  setState: (state: CatalogueUiState) => void
  reseller: ResellerSession | null
}) {
  const filtered = catalogueListings.filter((listing) => {
    if (listing.type === 'application') {
      return (
        (state.category === 'All Products' ||
          listing.application.categories.includes(state.category)) &&
        matchesCatalogueSearch(listing.application.searchText, state.search)
      )
    }

    const product = listing.product
    const searchText = [
      product.brand,
      product.name,
      product.duration,
      product.category,
      product.badge,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return (
      (state.category === 'All Products' || product.category === state.category) &&
      matchesCatalogueSearch(searchText, state.search)
    )
  })
  const visibleListings = [...filtered].sort((a, b) => {
    const values = (listing: CatalogueListing) => {
      if (listing.type === 'application') {
        return {
          price: listing.application.startingPrice,
          rating: listing.application.rating,
          sortId: listing.application.sortId,
        }
      }
      return {
        price: listing.product.price,
        rating: listing.product.rating ?? 0,
        sortId: listing.product.id,
      }
    }
    const first = values(a)
    const second = values(b)
    if (state.sort === 'price-low') return first.price - second.price
    if (state.sort === 'price-high') return second.price - first.price
    if (state.sort === 'rating') return second.rating - first.rating
    return first.sortId - second.sortId
  })
  return (
    <main className="inner-page page-shell">
      {reseller && (
        <div className="reseller-welcome">
          <span>
            <i /> Active Reseller
          </span>
          <p>{`Welcome back, ${reseller.fullName.split(' ')[0]}. Your reseller pricing is active.`}</p>
        </div>
      )}
      <div className="page-intro">
        <span className="eyebrow">The complete collection</span>
        <h1>Explore our digital catalogue.</h1>
        <p>Thoughtfully selected tools for modern work, creativity, privacy, and play.</p>
      </div>
      <div className="catalogue-tools">
        <label className="search">
          <Icon name="search" />
          <input
            value={state.search}
            onChange={(event) => setState({ ...state, search: event.target.value })}
            placeholder="Search products"
          />
        </label>
        <div className="catalogue-summary">
          <span>{visibleListings.length} results</span>
          <label>
            <span>Sort by</span>
            <select
              value={state.sort}
              onChange={(event) => setState({ ...state, sort: event.target.value })}
            >
              <option value="featured">Featured</option>
              <option value="price-low">Price: Low to high</option>
              <option value="price-high">Price: High to low</option>
              <option value="rating">Top rated</option>
            </select>
          </label>
        </div>
      </div>
      <div className="filter-row">
        {categories.map((c) => (
          <button
            className={state.category === c ? 'active' : ''}
            onClick={() => setState({ ...state, category: c })}
            key={c}
          >
            {c}
          </button>
        ))}
      </div>
      {visibleListings.length ? (
        <div className="product-grid">
          {visibleListings.map((listing) =>
            listing.type === 'application' ? (
              <ApplicationCard
                key={`application-${listing.application.id}`}
                application={listing.application}
                currency={currency}
                onAdd={add}
              />
            ) : (
              <ProductCard
                key={listing.product.id}
                product={listing.product}
                currency={currency}
                onAdd={() => add(listing.product.id)}
                onView={() => view(listing.product)}
              />
            ),
          )}
        </div>
      ) : (
        <div className="empty-state">
          <Icon name="search" size={36} />
          <h2>No products found</h2>
          <p>Try a different search or category.</p>
        </div>
      )}
    </main>
  )
}

function ApplicationPlans({
  application,
  currency,
  add,
  view,
  reseller,
}: {
  application: CatalogueApplicationGroup
  currency: Currency
  add: (id: number) => void
  view: (product: Product) => void
  reseller: ResellerSession | null
}) {
  const [category, setCategory] = useState('All')
  const showCategoryFilters = application.id === 'microsoftkeys'
  const categoryFilters = ['All', ...application.categories].map((name) => ({
    name,
    count:
      name === 'All'
        ? application.products.length
        : application.products.filter((product) => product.category === name).length,
  }))
  const visibleProducts =
    category === 'All'
      ? application.products
      : application.products.filter((product) => product.category === category)

  return (
    <main className="inner-page page-shell application-plans-page">
      {reseller && (
        <div className="reseller-welcome">
          <span>
            <i /> Active Reseller
          </span>
          <p>{`Welcome back, ${reseller.fullName.split(' ')[0]}. Your reseller pricing is active.`}</p>
        </div>
      )}
      <section className="application-plans-hero">
        <div className="application-plans-logo">
          <ProductVisual product={application.representativeProduct} />
        </div>
        <div>
          <span className="eyebrow">{application.category}</span>
          <h1>{application.heading}</h1>
          <p>{application.description}</p>
          <strong>
            {application.products.length} {application.itemLabel.toLowerCase()} available
          </strong>
        </div>
      </section>
      {showCategoryFilters && (
        <div className="filter-row" aria-label="Filter Microsoft Keys products">
          {categoryFilters.map((filter) => (
            <button
              className={category === filter.name ? 'active' : ''}
              onClick={() => setCategory(filter.name)}
              key={filter.name}
            >
              {filter.name} — {filter.count} {filter.count === 1 ? 'Product' : 'Products'}
            </button>
          ))}
        </div>
      )}
      <div className="product-grid">
        {visibleProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            currency={currency}
            onAdd={() => add(product.id)}
            onView={() => view(product)}
          />
        ))}
      </div>
    </main>
  )
}

type GuideSection = {
  id: string
  title: string
  intro: string
  steps?: string[]
  questions?: { question: string; answer: ReactNode }[]
}

const guideSections: GuideSection[] = [
  {
    id: 'order',
    title: 'How to Place an Order',
    intro:
      'Use the catalogue to compare the available product variants, durations, delivery windows, and prices before placing an order.',
    steps: [
      'Open the Catalogue and use search or category filters to find the product you need.',
      'Open View Details and confirm the exact product variant, subscription duration, currency, delivery wording, and account method.',
      'Select Add to Cart. Review the product name, plan, quantity, and price in the cart before continuing.',
      'Proceed to checkout and provide the requested contact and order information accurately.',
      'Complete the displayed payment instructions and retain your order confirmation for support reference.',
    ],
  },
  {
    id: 'payment',
    title: 'Payment Methods',
    intro:
      'Available payment methods and payment instructions are shown during checkout or supplied by Weber Store support for the specific order.',
    steps: [
      'Use only the payment details displayed by Weber Store during the current order process.',
      'Verify the order amount and selected currency before making payment.',
      'Include the correct order reference when requested so the payment can be matched accurately.',
      'Do not share card PINs, one-time passwords, full banking passwords, or unrelated account credentials.',
      'Payment verification may be required before a manually fulfilled product can be processed.',
    ],
  },
  {
    id: 'delivery',
    title: 'Product Delivery & Activation',
    intro:
      'Digital products are delivered according to the exact delivery window displayed on each product card and product detail view.',
    steps: [
      'Monitor the contact channel provided with your order for delivery or activation instructions.',
      'For voucher products, follow the supplied redemption steps and verify the product and duration before confirming redemption.',
      'For service-via-login or team-invite products, follow only the secure instructions provided for that specific order.',
      "Complete activation promptly and confirm that the expected plan is visible in the product's official application or website.",
      'If the displayed delivery window has passed, contact support with your order reference and a clear description of the issue.',
    ],
  },
  {
    id: 'security',
    title: 'Account Security',
    intro:
      'Protect the email address, account, and device used for your subscription throughout the order and activation process.',
    steps: [
      'Use a unique, strong password and enable multi-factor authentication when the product supports it.',
      'Never publish activation links, vouchers, backup codes, or account credentials.',
      'Use official product websites and applications when signing in or redeeming access.',
      'Review active sessions after activation and remove devices or sessions you do not recognize.',
      'Contact support immediately if you notice unexpected access, plan changes, or suspicious messages.',
    ],
  },
  {
    id: 'refunds',
    title: 'Refund & Replacement Policy',
    intro:
      'If a delivered product does not match the confirmed order or cannot be activated, report the issue promptly so Weber Store can review the order under the applicable store policy.',
    steps: [
      'Contact support with the order reference, product name, purchase date, and a concise explanation of the problem.',
      'Include relevant screenshots or error messages, but remove passwords, payment secrets, and other sensitive information.',
      'Allow support to verify the order and, where appropriate, provide troubleshooting or replacement steps.',
      'Refund or replacement eligibility depends on the applicable store policy, product type, delivery status, and review of the reported issue.',
      'Do not redeem, transfer, or continue using access after requesting cancellation unless support instructs you to do so.',
    ],
  },
  {
    id: 'faq',
    title: 'Frequently Asked Questions',
    intro: 'Quick answers about purchasing, activation, payments, renewals, and customer support.',
    questions: [
      {
        question: 'How do I choose the correct product variant?',
        answer:
          'Compare the product name, duration, delivery method, and any voucher or service-via-login wording before adding the item to your cart.',
      },
      {
        question: 'When will my subscription be activated?',
        answer:
          'Use the delivery time shown on the selected product. Different variants can have different delivery windows.',
      },
      {
        question: 'How is my payment verified?',
        answer:
          'Follow the checkout instructions and provide the requested order reference. Manual verification may be required before some orders are processed.',
      },
      {
        question: 'Will my subscription renew automatically?',
        answer:
          'Do not assume automatic renewal. Check the supplied product instructions and contact support before the plan ends if you need another term.',
      },
      {
        question: 'What information should I send to support?',
        answer:
          'Send your order reference, product name, and a clear issue description. Never send passwords, PINs, or one-time security codes.',
      },
    ],
  },
  {
    id: 'products',
    title: 'Product-Specific Guides',
    intro:
      'Always follow the delivery instructions supplied with your exact product variant. These checkpoints help you verify common Weber Store products.',
    questions: [
      {
        question: 'LinkedIn Premium',
        answer:
          'Confirm whether you purchased a voucher or service-via-login variant. For a voucher, redeem through the official LinkedIn flow. For a managed service, follow the order-specific secure instructions, then verify the correct Premium plan and duration in your LinkedIn account.',
      },
      {
        question: 'Adobe Creative Cloud',
        answer:
          'Use the official Adobe account and Creative Cloud application. Follow the delivered activation or invitation steps, then confirm the expected plan appears in your Adobe account before installing applications.',
      },
      {
        question: 'CapCut Pro',
        answer:
          'Follow the supplied account or team activation instructions in the official CapCut application. Confirm that Pro access and the purchased duration are visible before starting project work.',
      },
      {
        question: 'AutoDesk',
        answer: (
          <>
            <strong>Product Type:</strong> Ready Account | 1-Year Warranty | Gmail, Password &amp;
            Recovery Details. <strong>Key Features:</strong> 3-year access, up to 3,000 user
            invitations, multi-user management, eligible Autodesk educational products and
            after-sales support. <strong>Activation Method:</strong> Log in at manage.autodesk.com,
            secure your credentials and manage users according to Autodesk&apos;s eligibility and
            usage requirements.
          </>
        ),
      },
      {
        question: 'Other Digital Products',
        answer:
          'Check the exact product detail, duration, and delivery method on your order. Use the official product website or application and follow the instructions delivered for that specific item.',
      },
    ],
  },
]

function CustomerGuide() {
  const [query, setQuery] = useState('')
  const [openSection, setOpenSection] = useState('order')
  const normalizedQuery = query.trim().toLowerCase()
  const filteredSections = guideSections.filter((section) =>
    [
      section.title,
      section.intro,
      ...(section.steps ?? []),
      ...(section.questions?.flatMap((item) => [item.question, item.answer]) ?? []),
    ]
      .join(' ')
      .toLowerCase()
      .includes(normalizedQuery),
  )

  return (
    <main className="inner-page guide-page">
      <div className="page-shell">
        <div className="guide-hero">
          <span className="eyebrow">WEBER STORE SUPPORT</span>
          <h1>How Can We Help You?</h1>
          <p>Find clear ordering, activation, security, payment, and product guidance.</p>
          <label className="guide-search">
            <Icon name="search" size={19} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search customer guides"
              aria-label="Search customer guides"
            />
          </label>
        </div>

        <div className="guide-layout">
          <nav className="guide-index" aria-label="Customer guide sections">
            {guideSections.map((section, index) => (
              <button key={section.id} onClick={() => setOpenSection(section.id)}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                {section.title}
              </button>
            ))}
          </nav>
          <div className="guide-sections">
            {filteredSections.map((section) => {
              const isOpen = normalizedQuery.length > 0 || openSection === section.id
              return (
                <article className={`guide-section ${isOpen ? 'open' : ''}`} key={section.id}>
                  <button
                    className="guide-section-trigger"
                    onClick={() => setOpenSection(isOpen ? '' : section.id)}
                    aria-expanded={isOpen}
                  >
                    <span>{section.title}</span>
                    <Icon name={isOpen ? 'minus' : 'plus'} />
                  </button>
                  <div className="guide-section-content">
                    <div>
                      <p>{section.intro}</p>
                      {section.steps && (
                        <ol>
                          {section.steps.map((step) => (
                            <li key={step}>{step}</li>
                          ))}
                        </ol>
                      )}
                      {section.questions && (
                        <div className="guide-questions">
                          {section.questions.map((item) => (
                            <details key={item.question}>
                              <summary>{item.question}</summary>
                              <p>{item.answer}</p>
                            </details>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
            {filteredSections.length === 0 && (
              <div className="guide-empty">
                <Icon name="search" size={30} />
                <h2>No matching guide found</h2>
                <p>Try searching for ordering, payment, activation, security, or a product name.</p>
              </div>
            )}
          </div>
        </div>

        <section className="guide-support">
          <div>
            <span className="eyebrow">CUSTOMER SUPPORT</span>
            <h2>Still need a hand?</h2>
            <p>Have your order reference ready and send the support team a clear description.</p>
          </div>
          <a href={WHATSAPP_URL} target="_blank" rel="noreferrer">
            <Icon name="whatsapp" size={19} />
            WhatsApp Support
            <Icon name="arrow" size={16} />
          </a>
        </section>
      </div>
    </main>
  )
}

const serviceItems = [
  [
    'AI Tools & Solutions',
    'Work smarter with intelligent tools for writing, research, and development.',
    'layers',
  ],
  [
    'Career & Professional',
    'Premium resources that help your applications and work stand out.',
    'globe',
  ],
  [
    'Website Building',
    'Build polished digital experiences with powerful modern platforms.',
    'star',
  ],
  ['Automation', 'Simplify repetitive work and keep your everyday systems moving.', 'bolt'],
  ['Design & Creative', 'Professional tools and resources to bring strong ideas to life.', 'star'],
  [
    'Privacy & Security',
    'Trusted solutions to keep your digital life private and protected.',
    'shield',
  ],
]

function Services({ go }: { go: (p: Page) => void }) {
  return (
    <main className="inner-page page-shell">
      <div className="page-intro">
        <span className="eyebrow">What we offer</span>
        <h1>Digital solutions for every need.</h1>
        <p>
          Premium digital tools and subscriptions designed for productivity, creativity, learning,
          and everyday life.
        </p>
      </div>
      <div className="service-grid">
        {serviceItems.map(([title, copy, icon], i) => (
          <article key={title}>
            <span className="service-index">0{i + 1}</span>
            <div className="service-icon">
              <Icon name={icon} />
            </div>
            <h2>{title}</h2>
            <p>{copy}</p>
            <button className="text-link" onClick={() => go('catalogue')}>
              Explore products <Icon name="arrow" size={16} />
            </button>
          </article>
        ))}
      </div>
      <section className="services-development-overview">
        <div>
          <span className="eyebrow">SOFTWARE HOUSE SERVICES</span>
          <h2>Software Development &amp; IT Solutions</h2>
          <p>
            Alongside premium digital subscriptions, Weber Store offers software development
            services for businesses and individuals. Explore professional website development,
            e-commerce solutions, mobile app development, custom software, UI/UX design, automation,
            and technical support.
          </p>
        </div>
        <ul>
          {[
            'Website & E-Commerce Development',
            'Custom Software Solutions',
            'Mobile Application Development',
            'UI/UX Design',
            'AI & Business Automation',
            'Backend & API Integration',
            'Software Maintenance',
          ].map((item) => (
            <li key={item}>
              <Icon name="check" size={15} />
              {item}
            </li>
          ))}
        </ul>
        <Button onClick={() => go('development')}>View All Development Services</Button>
      </section>
      <aside className="services-reviews-link">
        <div>
          <span className="eyebrow">CUSTOMER EXPERIENCES</span>
          <h2>See what Weber Store customers have shared.</h2>
        </div>
        <Button variant="outline" onClick={() => go('reviews')}>
          Read Customer Reviews
        </Button>
      </aside>
      <section className="cta compact-cta">
        <div>
          <span className="eyebrow">Not sure where to begin?</span>
          <h2>We’ll help you find the right fit.</h2>
        </div>
        <Button variant="light" onClick={() => go('contact')}>
          Talk to us
        </Button>
      </section>
    </main>
  )
}

function Process({ go }: { go: (p: Page) => void }) {
  const [open, setOpen] = useState(0)
  const faqs = [
    [
      'How quickly will I receive my product?',
      'Most digital products are delivered shortly after payment confirmation. Exact delivery details are always shown on the product page.',
    ],
    [
      'Are purchases secure?',
      'Yes. We prioritize safe checkout, clear order communication, and privacy-conscious fulfillment.',
    ],
    [
      'Can I get help after buying?',
      'Absolutely. Our support team is here to help with access and product-related questions.',
    ],
  ]
  return (
    <main className="inner-page page-shell">
      <div className="page-intro">
        <span className="eyebrow">Simple and transparent</span>
        <h1>How WEBER works.</h1>
        <p>From browsing to delivery, every step is made to feel clear, secure, and effortless.</p>
      </div>
      <div className="timeline">
        {[
          ['01', 'Browse the catalogue', 'Discover premium products by category or use case.'],
          ['02', 'Select your product', 'Review the details and choose the plan that suits you.'],
          ['03', 'Complete checkout', 'Place your order through our secure, simple process.'],
          ['04', 'Receive your order', 'Get your access details with clear next steps.'],
        ].map(([n, t, c]) => (
          <article key={n}>
            <span>{n}</span>
            <div>
              <h2>{t}</h2>
              <p>{c}</p>
            </div>
          </article>
        ))}
      </div>
      <section className="faq-section">
        <SectionHead eyebrow="Common questions" title="Everything you need to know." />
        <div className="faq-list">
          {faqs.map(([q, a], i) => (
            <article className={open === i ? 'open' : ''} key={q}>
              <button onClick={() => setOpen(open === i ? -1 : i)}>
                <span>{q}</span>
                <Icon name={open === i ? 'minus' : 'plus'} />
              </button>
              <div>
                <p>{a}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="cta compact-cta">
        <div>
          <h2>Ready to explore?</h2>
          <p>Find your next essential digital tool.</p>
        </div>
        <Button variant="light" onClick={() => go('catalogue')}>
          Browse catalogue
        </Button>
      </section>
    </main>
  )
}

function About({ go }: { go: (p: Page) => void }) {
  return (
    <main className="inner-page page-shell about-editor-shadow">
      <div className="page-intro split-intro">
        <div>
          <span className="eyebrow">About WEBER STORE</span>
          <h1 className="about-main-heading">
            WEBER{' '}
            <span className="about-since fg-inline-italic" data-fge-id="fge-153">
              SINCE 2021
            </span>{' '}
            Digital progress should feel simple.
          </h1>
        </div>
        <p>
          We’re building a more thoughtful marketplace for modern digital products one where
          quality, clarity, and support come as standard.
        </p>
      </div>
      <div className="about-visual">
        <div className="about-visual-copy">
          <span>OUR BELIEF</span>
          <strong>
            Better tools create
            <br />
            better possibilities.
          </strong>
          <small>CURATED • PROTECTED • DELIVERED</small>
        </div>
        <div className="about-marketplace" aria-hidden="true">
          <span className="market-card market-card-back">
            <i>SECURE</i>
            <b>
              <Icon name="shield" size={28} />
            </b>
          </span>
          <span className="market-card market-card-front">
            <i>WEBER / 2026</i>
            <b>W</b>
            <small>DIGITAL MARKETPLACE</small>
          </span>
          <span className="market-orb" />
        </div>
      </div>
      <section className="story-grid">
        <div>
          <span className="eyebrow">Our story</span>
          <h2>Created for a smarter digital world.</h2>
        </div>
        <div>
          <p>
            WEBER STORE began with a simple idea: finding dependable digital products shouldn’t be
            complicated. We bring useful software, premium subscriptions, and online tools together
            in one carefully curated space.
          </p>
          <p>
            Our mission is to make high-quality digital solutions more accessible, while giving
            every customer a seamless and trustworthy experience.
          </p>
        </div>
      </section>
      <section className="about-development">
        <span className="eyebrow">EXPANDING OUR DIGITAL OFFERING</span>
        <h2>More Than Digital Products — Your Partner in Digital Development</h2>
        <p>
          Since 2021, Weber Store has focused on making premium digital products and subscriptions
          more accessible. As our digital offerings continue to evolve, we are also introducing
          software development and IT solutions to support businesses, startups, and entrepreneurs.
          Our services include website development, e-commerce solutions, mobile applications,
          custom software, UI/UX design, and business automation. By bringing digital products and
          development services together, Weber Store aims to help customers access the tools and
          technology they need to grow.
        </p>
        <Button variant="outline" onClick={() => go('development')}>
          Explore Development Services
        </Button>
      </section>
      <div className="value-grid">
        {[
          ['Quality', 'We choose products with real purpose and lasting value.', 'star'],
          ['Security', 'We protect your experience from checkout to delivery.', 'shield'],
          ['Reliability', 'We show up with clear information and dependable support.', 'support'],
        ].map(([t, c, icon], i) => (
          <article key={t} className="value-card">
            <span>0{i + 1}</span>
            <i>
              <Icon name={icon} size={22} />
            </i>
            <h2>{t}</h2>
            <p>{c}</p>
          </article>
        ))}
      </div>
      <section className="cta compact-cta">
        <div>
          <h2>Let’s build a better digital experience.</h2>
        </div>
        <Button variant="light" onClick={() => go('contact')}>
          Connect with us
        </Button>
      </section>
    </main>
  )
}

function Contact({ go }: { go: (p: Page) => void }) {
  const [sent, setSent] = useState(false)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSent(true)
  }
  return (
    <main className="inner-page page-shell contact-page">
      <div className="contact-layout">
        <section className="contact-intro">
          <span className="eyebrow">Contact WEBER STORE</span>
          <h1>Let’s get in touch.</h1>
          <p>Have a question about our digital products or subscriptions? We’re here to help.</p>
          <div className="contact-options">
            <a href={EMAIL_URL}>
              <span>
                <Icon name="mail" size={20} />
              </span>
              <div>
                <small>SUPPORT EMAIL</small>
                <b>weberzstore@gmail.com</b>
              </div>
              <Icon name="arrow" size={16} />
            </a>
            <a href={WHATSAPP_URL} target="_blank" rel="noreferrer">
              <span>
                <Icon name="whatsapp" size={20} />
              </span>
              <div>
                <small>WHATSAPP SUPPORT</small>
                <b>Start a conversation</b>
              </div>
              <Icon name="arrow" size={16} />
            </a>
          </div>
          <div className="contact-art" aria-hidden="true">
            <span className="contact-orbit" />
            <span className="message-card message-card-main">
              <i>
                <Icon name="mail" size={24} />
              </i>
              <b>We’re listening.</b>
              <small>WEBER SUPPORT</small>
            </span>
            <span className="message-card message-card-small">
              <Icon name="whatsapp" size={20} />
            </span>
            <span className="contact-sphere" />
          </div>
          <div className="contact-availability">
            <span>Support availability</span>
            <b>Monday–Saturday</b>
            <small>We typically respond within one business day.</small>
          </div>
        </section>
        <form onSubmit={submit} className="contact-form contact-form-premium">
          {sent ? (
            <div className="success">
              <span>
                <Icon name="check" size={28} />
              </span>
              <h2>Message received.</h2>
              <p>Thanks for reaching out. Our team will reply as soon as possible.</p>
              <button type="button" className="text-link" onClick={() => setSent(false)}>
                Send another message <Icon name="arrow" size={15} />
              </button>
            </div>
          ) : (
            <>
              <div className="form-heading">
                <span>Send a message</span>
                <h2>How can we help?</h2>
                <p>Share a few details and our support team will get back to you.</p>
              </div>
              <div className="form-row">
                <label>
                  Full name
                  <input required placeholder="Your name" />
                </label>
                <label>
                  Email address
                  <input required type="email" placeholder="you@example.com" />
                </label>
              </div>
              <div className="form-row">
                <label>
                  Subject
                  <input required placeholder="How can we help?" />
                </label>
              </div>
              <label>
                Message
                <textarea required rows={6} placeholder="Tell us a little more..." />
              </label>
              <Button type="submit">Send message</Button>
            </>
          )}
        </form>
      </div>
      <section className="contact-development-enquiries">
        <div>
          <span className="eyebrow">DEVELOPMENT ENQUIRIES</span>
          <h2>Planning a website, application, or custom software project?</h2>
          <p>
            Contact the dedicated Weber Store Development team for software and IT service
            enquiries.
          </p>
        </div>
        <div className="contact-development-links">
          <a href="mailto:contact.codings@gmail.com">
            <Icon name="mail" size={18} />
            contact.codings@gmail.com
          </a>
          <a href="https://wa.me/923356886884" target="_blank" rel="noreferrer">
            <Icon name="whatsapp" size={18} />
            +92 3356886884
          </a>
        </div>
        <Button onClick={() => go('development')}>Explore Development Services</Button>
      </section>
    </main>
  )
}

function Bulk() {
  return (
    <main className="inner-page page-shell">
      <div className="page-intro">
        <span className="eyebrow">Business & teams</span>
        <h1>Bulk digital solutions, better value.</h1>
        <p>Tell us what your team needs and we’ll create a tailored, transparent quotation.</p>
      </div>
      <div className="contact-grid">
        <form className="contact-form" onSubmit={(e) => e.preventDefault()}>
          <div className="form-row">
            <label>
              Full name
              <input placeholder="Your name" />
            </label>
            <label>
              Business name
              <input placeholder="Company or team" />
            </label>
          </div>
          <div className="form-row">
            <label>
              Email
              <input type="email" placeholder="you@company.com" />
            </label>
            <label>
              WhatsApp number
              <input placeholder="+00 000 000000" />
            </label>
          </div>
          <div className="form-row">
            <label>
              Product
              <input placeholder="Product of interest" />
            </label>
            <label>
              Quantity
              <input type="number" placeholder="10" />
            </label>
          </div>
          <label>
            Additional requirements
            <textarea rows={5} placeholder="Tell us about your needs..." />
          </label>
          <Button>Request a quote</Button>
        </form>
        <aside className="contact-aside">
          <span className="eyebrow">Why bulk?</span>
          <h2>Made for growing teams.</h2>
          {[
            'One point of contact',
            'Tailored product selection',
            'Clear fulfillment process',
            'Reliable customer support',
          ].map((t) => (
            <div className="aside-check" key={t}>
              <Icon name="check" size={16} />
              {t}
            </div>
          ))}
        </aside>
      </div>
    </main>
  )
}

function Track() {
  const [order, setOrder] = useState<null | {
    orderReference: string
    status: string
    createdAt: string
    currency: Currency
    finalTotal: number
    lines: { productName: string; plan: string; duration?: string; quantity: number }[]
  }>(null)
  const [message, setMessage] = useState('')
  const statusLabel = (status: string) =>
    ({
      awaiting_payment: 'Awaiting Payment',
      pending_payment_verification: 'Pending Payment Verification',
      payment_verified: 'Payment Verified',
      payment_rejected: 'Payment Rejected',
      additional_information_required: 'Additional Information Required',
      completed: 'Completed',
      cancelled: 'Cancelled',
    })[status] ?? status.replaceAll('_', ' ')
  return (
    <main className="inner-page page-shell narrow-page">
      <div className="page-intro">
        <span className="eyebrow">Order updates</span>
        <h1>Track your order.</h1>
        <p>Enter your order information to view the latest status.</p>
      </div>
      <form
        className="track-form"
        onSubmit={async (e) => {
          e.preventDefault()
          setMessage('')
          setOrder(null)
          const data = new FormData(e.currentTarget)
          const response = await fetch('/api/orders/track', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderReference: data.get('orderReference'),
              customerEmail: data.get('customerEmail'),
            }),
          })
          const result = await response.json().catch(() => ({}))
          if (!response.ok) {
            setMessage(result.message ?? 'Unable to track this order.')
            return
          }
          setOrder(result.order)
        }}
      >
        <label>
          Order ID
          <input name="orderReference" required placeholder="e.g. WB-ABC123-456" />
        </label>
        <label>
          Email address
          <input name="customerEmail" required type="email" placeholder="you@example.com" />
        </label>
        <Button type="submit">Track order</Button>
      </form>
      {message && <p className="form-message error">{message}</p>}
      {order && (
        <div className="order-result">
          <div>
            <span>{new Date(order.createdAt).toLocaleDateString()}</span>
            <b>{order.orderReference}</b>
          </div>
          <div className="tracked-order-products">
            {order.lines.map((line) => (
              <span key={`${line.productName}-${line.duration}`}>
                {line.productName} — {line.duration ?? line.plan} × {line.quantity}
              </span>
            ))}
          </div>
          <div className="tracked-order-status">
            <span>Current Status</span>
            <b>{statusLabel(order.status)}</b>
            <strong>
              {order.currency === 'PKR' ? 'Rs. ' : '$'}
              {order.finalTotal.toLocaleString('en-US', { maximumFractionDigits: 2 })}
            </strong>
          </div>
        </div>
      )}
    </main>
  )
}

function useDialogFocus<T extends HTMLElement>(onClose: () => void) {
  const dialogRef = useRef<T>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    const focusableSelector =
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(focusableSelector)).filter(
        (element) => element.offsetParent !== null,
      )
      if (!focusable.length) {
        event.preventDefault()
        dialog.focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    dialog.focus()
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus()
    }
  }, [])

  return dialogRef
}

function ProductDetail({
  product,
  variants,
  currency,
  detailsById,
  reseller,
  onClose,
  onAdd,
}: {
  product: Product
  variants?: Product[]
  currency: Currency
  detailsById: Record<number, ProductDetails>
  reseller: ResellerSession | null
  onClose: () => void
  onAdd: (productId: number, quantity: number) => void
}) {
  const [quantity, setQuantity] = useState(1)
  const [selectedVariantId, setSelectedVariantId] = useState(variants?.[0]?.id ?? product.id)
  const dialogRef = useDialogFocus<HTMLDivElement>(onClose)
  const activeProduct = variants?.find((variant) => variant.id === selectedVariantId) ?? product
  const isCatalogueProduct = Boolean(activeProduct.duration)
  const isAutodeskAllApps = product.name === 'Autodesk All Apps'
  const details = detailsById[activeProduct.id]
  const usd = (value: number) =>
    `$${value.toLocaleString('en-US', { minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 })}`
  const displayPrice = (value: number) =>
    currency === 'USD' ? usd(value) : `Rs. ${(value * 280).toLocaleString('en-US')}`
  const price = displayPrice(activeProduct.price)
  const unitPrice = currency === 'PKR' ? activeProduct.price * 280 : activeProduct.price
  const pricing = calculateResellerLine({ reseller, unitPrice, quantity, currency })
  const activeReseller = isActiveReseller(reseller)
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="product-modal"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-detail-title"
        tabIndex={-1}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <BackButton onClick={onClose} className="overlay-back-button" />
        <button className="modal-close" onClick={onClose}>
          <Icon name="close" />
        </button>
        <div className="modal-visual">
          <ProductVisual product={product} />
        </div>
        <div className="modal-info">
          <span className="eyebrow">{activeProduct.category}</span>
          <h2 id="product-detail-title">
            {isAutodeskAllApps ? <>Autodesk&nbsp;&nbsp;User Access</> : product.name}
          </h2>
          {isCatalogueProduct ? (
            <p>
              {isAutodeskAllApps
                ? 'Autodesk All Apps • 1-3 Years'
                : activeProduct.description || `${activeProduct.name} • ${activeProduct.duration}`}
            </p>
          ) : (
            <p>
              {product.description} Carefully selected by WEBER STORE for a dependable premium
              experience.
            </p>
          )}
          {variants && variants.length > 1 && (
            <div
              className="product-variant-selector"
              role="radiogroup"
              aria-label={`${product.name} purchase options`}
            >
              <span>Choose a purchase option</span>
              <div>
                {variants.map((variant) => {
                  const selected = variant.id === activeProduct.id
                  return (
                    <button
                      className={selected ? 'selected' : ''}
                      key={variant.id}
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setSelectedVariantId(variant.id)}
                    >
                      <span>
                        <b>{variant.name}</b>
                        <small>
                          {variant.duration} • {variant.delivery}
                        </small>
                      </span>
                      <strong>{displayPrice(variant.price)}</strong>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
          <div className="modal-price-row">
            <strong className="modal-price">{price}</strong>
            {activeProduct.originalPrice !== undefined && (
              <del>{displayPrice(activeProduct.originalPrice)}</del>
            )}
          </div>
          <div className="plan">
            <span>
              <Icon name="check" size={15} />
            </span>
            <div>
              <b>{activeProduct.duration ?? activeProduct.tag}</b>
              {isCatalogueProduct ? (
                activeProduct.delivery && <small>{activeProduct.delivery}</small>
              ) : (
                <small>Digital delivery • Customer support included</small>
              )}
            </div>
          </div>
          {isCatalogueProduct ? (
            <ul className="product-detail-facts">
              {activeProduct.rating !== undefined && (
                <li>
                  <Icon name="star" size={15} />
                  Rating {activeProduct.rating}
                  {activeProduct.reviews !== undefined && ` from ${activeProduct.reviews} reviews`}
                </li>
              )}
              {activeProduct.delivery && (
                <li>
                  <Icon name="bolt" size={15} />
                  Delivery: {activeProduct.delivery}
                </li>
              )}
              {activeProduct.badge && (
                <li>
                  <Icon name="check" size={15} />
                  {activeProduct.badge}
                </li>
              )}
              {activeProduct.stock && (
                <li>
                  <Icon name="check" size={15} />
                  {activeProduct.stock}
                </li>
              )}
            </ul>
          ) : (
            <ul>
              <li>
                <Icon name="check" size={15} />
                Secure digital fulfillment
              </li>
              <li>
                <Icon name="check" size={15} />
                Clear setup instructions
              </li>
              <li>
                <Icon name="check" size={15} />
                Support when you need it
              </li>
            </ul>
          )}
          <div className="product-detail-purchase">
            <div className="quantity-control product-detail-quantity">
              <button
                onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                aria-label={`Reduce ${activeProduct.name} quantity`}
              >
                −
              </button>
              <span>{quantity}</span>
              <button
                onClick={() => setQuantity((current) => current + 1)}
                aria-label={`Increase ${activeProduct.name} quantity`}
              >
                +
              </button>
            </div>
            <Button onClick={() => onAdd(activeProduct.id, quantity)}>
              Add {quantity > 1 ? `${quantity} to` : 'to'} cart
            </Button>
          </div>
          {pricing.discountPercentage > 0 && (
            <div className="line-discount">
              <strong>10% Reseller Discount Applied</strong>
              <small>Original subtotal: {formatStoreAmount(pricing.subtotal, currency)}</small>
              <small>
                Reseller discount: −{formatStoreAmount(pricing.discountAmount, currency)}
              </small>
              <small>Discounted total: {formatStoreAmount(pricing.total, currency)}</small>
            </div>
          )}
          {activeReseller && reseller && quantity >= RESELLER_BULK_MIN_QUANTITY && (
            <BulkQuoteCard
              resellerId={reseller.resellerId}
              product={activeProduct}
              quantity={quantity}
              currency={currency}
              originalSubtotal={formatStoreAmount(pricing.subtotal, currency)}
            />
          )}
          {details && (
            <div className="product-detail-content">
              <section>
                <span>Premium Features</span>
                <ul>
                  {details.premiumFeatures.map((feature) => (
                    <li key={feature}>
                      <Icon name="check" size={14} />
                      {feature}
                    </li>
                  ))}
                </ul>
              </section>
              <section>
                <span>Activation Method</span>
                <ol>
                  {details.activationMethod.map((step, index) => (
                    <li key={step}>
                      <b>{String(index + 1).padStart(2, '0')}</b>
                      {step}
                    </li>
                  ))}
                </ol>
              </section>
              {!!details.activationRequirements.length && (
                <section>
                  <span>Important Requirements</span>
                  <ul>
                    {details.activationRequirements.map((requirement) => (
                      <li key={requirement}>
                        <Icon name="shield" size={14} />
                        {requirement}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {!!details.importantNotes.length && (
                <aside>
                  {details.importantNotes.map((note) => (
                    <p key={note}>{note}</p>
                  ))}
                </aside>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const formatStoreAmount = (value: number, currency: Currency) =>
  currency === 'USD'
    ? `$${value.toLocaleString('en-US', {
        minimumFractionDigits: value % 1 ? 2 : 0,
        maximumFractionDigits: 2,
      })}`
    : `Rs. ${value.toLocaleString('en-US')}`

function BulkQuoteCard({
  resellerId,
  product,
  quantity,
  currency,
  originalSubtotal,
}: {
  resellerId: string
  product: Product
  quantity: number
  currency: Currency
  originalSubtotal: string
}) {
  const plan = product.duration ?? product.tag
  const href = buildResellerBulkWhatsAppUrl({
    resellerId,
    productName: product.name,
    plan,
    quantity,
    originalSubtotal,
  })
  return (
    <div className="bulk-quote-card">
      <strong>Ordering More Than 20 Units?</strong>
      <p>
        Looking for a better bulk price? Contact Weber Store on WhatsApp for a custom reseller
        discount.
      </p>
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        onClick={() => {
          void fetch('/api/reseller/bulk-request', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productId: product.id, quantity, currency }),
            keepalive: true,
          })
        }}
      >
        Contact on WhatsApp for More Discount
      </a>
    </div>
  )
}

function CartDrawer({
  ids,
  detailsById,
  close,
  remove,
  setQuantity,
  currency,
  checkout,
  reseller,
}: {
  ids: number[]
  detailsById: Record<number, ProductDetails>
  close: () => void
  remove: (id: number) => void
  setQuantity: (id: number, quantity: number) => void
  currency: Currency
  checkout: () => Promise<void>
  reseller: ResellerSession | null
}) {
  const dialogRef = useDialogFocus<HTMLElement>(close)
  const quantities = ids.reduce<Record<number, number>>((map, id) => {
    map[id] = (map[id] ?? 0) + 1
    return map
  }, {})
  const items = Object.entries(quantities)
    .map(([id, quantity]) => ({ product: allProducts.find((p) => p.id === Number(id))!, quantity }))
    .filter((item) => item.product)
  const lines = items.map(({ product, quantity }) => {
    const pricing = calculateResellerLine({
      reseller,
      unitPrice: currency === 'PKR' ? product.price * 280 : product.price,
      quantity,
      currency,
    })
    return {
      product,
      quantity,
      subtotal: pricing.subtotal,
      percent: pricing.discountPercentage,
      discount: pricing.discountAmount,
      total: pricing.total,
    }
  })
  const retailTotal = lines.reduce((sum, line) => sum + line.subtotal, 0)
  const discountTotal = lines.reduce((sum, line) => sum + line.discount, 0)
  const total = retailTotal - discountTotal
  const amount = (n: number) =>
    currency === 'USD'
      ? `$${n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`
      : `Rs. ${n.toLocaleString('en-US')}`
  return (
    <div className="drawer-backdrop" onMouseDown={close}>
      <aside
        className="cart-drawer"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        tabIndex={-1}
        onMouseDown={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
      >
        <BackButton onClick={close} className="drawer-back-button" />
        <div className="drawer-head">
          <div>
            <span>YOUR CART</span>
            <h2 id="cart-drawer-title">
              {ids.length ? `${ids.length} item${ids.length > 1 ? 's' : ''}` : 'Your cart is empty'}
            </h2>
          </div>
          <button onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        <div className="cart-scroll-content">
          {lines.length ? (
            <>
              <div className="cart-items">
                {lines.map(
                  ({ product: p, quantity, subtotal, percent, discount, total: lineTotal }) => {
                    const productDetails = detailsById[p.id]
                    return (
                      <article className="reseller-cart-line" key={p.id}>
                        <ProductVisual product={p} compact />
                        <div>
                          <b>{p.name}</b>
                          <small>{p.duration ?? p.tag}</small>
                          <span className="cart-unit-price">
                            {amount(currency === 'PKR' ? p.price * 280 : p.price)} each
                          </span>
                          {p.delivery && <small>Delivery: {p.delivery}</small>}
                          <div className="quantity-control">
                            <button
                              onClick={() => setQuantity(p.id, Math.max(1, quantity - 1))}
                              aria-label={`Reduce ${p.name} quantity`}
                            >
                              −
                            </button>
                            <span>{quantity}</span>
                            <button
                              onClick={() => setQuantity(p.id, quantity + 1)}
                              aria-label={`Increase ${p.name} quantity`}
                            >
                              +
                            </button>
                          </div>
                          <small>Subtotal: {amount(subtotal)}</small>
                          {isActiveReseller(reseller) && quantity < 5 && (
                            <em>
                              Add at least 5 units of this product to unlock your 10% reseller
                              discount.
                            </em>
                          )}
                          {percent > 0 && (
                            <div className="line-discount">
                              <strong>10% Reseller Discount Applied</strong>
                              <small>
                                −{amount(discount)} · Line total {amount(lineTotal)}
                              </small>
                            </div>
                          )}
                          {productDetails && (
                            <div className="cart-product-details">
                              <details>
                                <summary>Premium Features</summary>
                                <ul>
                                  {productDetails.premiumFeatures.map((feature) => (
                                    <li key={feature}>{feature}</li>
                                  ))}
                                </ul>
                              </details>
                              <details>
                                <summary>Activation Method</summary>
                                <ol>
                                  {productDetails.activationMethod.map((step) => (
                                    <li key={step}>{step}</li>
                                  ))}
                                </ol>
                                {!!productDetails.activationRequirements.length && (
                                  <>
                                    <strong>Requirements</strong>
                                    <ul>
                                      {productDetails.activationRequirements.map((requirement) => (
                                        <li key={requirement}>{requirement}</li>
                                      ))}
                                    </ul>
                                  </>
                                )}
                                {productDetails.importantNotes.map((note) => (
                                  <p key={note}>{note}</p>
                                ))}
                              </details>
                            </div>
                          )}
                          {isActiveReseller(reseller) &&
                            reseller &&
                            quantity >= RESELLER_BULK_MIN_QUANTITY && (
                              <BulkQuoteCard
                                resellerId={reseller.resellerId}
                                product={p}
                                quantity={quantity}
                                currency={currency}
                                originalSubtotal={amount(subtotal)}
                              />
                            )}
                        </div>
                        <button onClick={() => remove(p.id)} aria-label={`Remove ${p.name}`}>
                          <Icon name="trash" size={18} />
                        </button>
                      </article>
                    )
                  },
                )}
              </div>
              <div className="cart-total">
                <span>Subtotal</span>
                <b>{amount(retailTotal)}</b>
                {discountTotal > 0 && (
                  <>
                    <span>Reseller Discount (10%)</span>
                    <b className="discount-total">−{amount(discountTotal)}</b>
                  </>
                )}
                <span>Final Total</span>
                <b>{amount(total)}</b>
                <small>Taxes, if applicable, calculated at checkout.</small>
                <Button onClick={() => void checkout()}>Proceed to checkout</Button>
                <button className="continue" onClick={close}>
                  Continue shopping
                </button>
              </div>
            </>
          ) : (
            <div className="drawer-empty">
              <span>
                <Icon name="cart" size={30} />
              </span>
              <p>Your next favorite digital tool could be just a click away.</p>
              <Button onClick={close}>Explore products</Button>
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}

function Footer({ go }: { go: (p: Page) => void }) {
  return (
    <footer className="footer-editor-background">
      <div className="page-shell footer-grid">
        <div className="footer-brand">
          <Logo inverted onClick={() => go('home')} />
          <p>Premium digital tools for work, creativity, learning, and everything in between.</p>
          <span>Quality &nbsp;•&nbsp; Security &nbsp;•&nbsp; Reliability</span>
        </div>
        <div>
          <h3>Quick links</h3>
          {[
            ['Home', 'home'],
            ['Development', 'development'],
            ['Customer Reviews', 'reviews'],
            ['Services', 'services'],
            ['Process', 'process'],
            ['About Us', 'story'],
            ['Contact Us', 'contact'],
          ].map(([l, p]) => (
            <button key={l} onClick={() => go(p as Page)}>
              {l}
            </button>
          ))}
        </div>
        <div>
          <h3>Explore</h3>
          {[
            ['Catalogue', 'catalogue'],
            ['Our Top Picks', 'home'],
            ['Bulk Pricing', 'bulk'],
            ['Track Order', 'track'],
          ].map(([l, p]) => (
            <button key={l} onClick={() => go(p as Page)}>
              {l}
            </button>
          ))}
        </div>
        <div>
          <h3>Support</h3>
          <a href={EMAIL_URL}>weberzstore@gmail.com</a>
          <a href={WHATSAPP_URL}>WhatsApp</a>
          <button onClick={() => go('process')}>FAQ</button>
          <a href="/privacy-policy">Privacy Policy</a>
        </div>
      </div>
      <div className="footer-bottom page-shell">
        <p className="footer-ethics">
          We uphold ethical business practices and legitimate digital services, with zero tolerance
          for illegal activations, carding, fraud, or unauthorized access.
        </p>
        <div className="footer-bottom-left">
          <span>© 2026 WEBER STORE. All rights reserved.</span>
          <nav className="footer-socials" aria-label="Weber Store social media">
            <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <circle cx="5.34" cy="5.37" r="2.06" />
                <path d="M3.56 9h3.56v11.45H3.56z" />
                <path d="M9.35 9h3.42v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28h-3.56v-5.57c0-1.33-.02-3.03-1.85-3.03-1.85 0-2.13 1.44-2.13 2.94v5.66H9.35z" />
              </svg>
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
            >
              <Icon name="instagram" size={18} />
            </a>
            <a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer" aria-label="Facebook">
              <Icon name="facebook" size={18} />
            </a>
            <a href={X_URL} target="_blank" rel="noopener noreferrer" aria-label="X">
              <Icon name="x" size={18} />
            </a>
          </nav>
        </div>
        <span className="footer-credit">Powered by Codings</span>
        <span className="footer-bottom-spacer" aria-hidden="true" />
      </div>
    </footer>
  )
}

const pagePaths: Record<Page, string> = {
  home: '/',
  catalogue: '/catalogue',
  services: '/services',
  development: '/development',
  reviews: '/reviews',
  process: '/process',
  about: '/about',
  story: '/our-story',
  contact: '/contact',
  bulk: '/bulk-pricing',
  track: '/track-order',
  guide: '/customer-guide',
  privacy: '/privacy-policy',
  checkout: '/checkout',
  payment: '/payment',
  paymentSuccess: '/payment/success',
}

export default function StoreApp({
  initialPage = 'home',
  initialCatalogueGroup,
  productDetails,
  catalogue = null,
}: {
  initialPage?: Page
  initialCatalogueGroup?: string
  productDetails: Record<number, ProductDetails>
  catalogue?: CataloguePayload | null
}) {
  // The server rendered with this catalogue; the client starts from the same one.
  applyLiveCatalogue(catalogue)
  useWarmPageChunks(initialPage)
  const [page, setPage] = useState<Page>(initialPage)
  const [currency, setCurrency] = useState<Currency>('USD')
  const [cart, setCart] = useState<number[]>([])
  const [cartReady, setCartReady] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [cartConfirmation, setCartConfirmation] = useState('')
  const [selected, setSelected] = useState<Product | null>(null)
  const [selectedVariants, setSelectedVariants] = useState<Product[] | undefined>()
  const [reseller, setReseller] = useState<ResellerSession | null>(null)
  const [navigationHistory, setNavigationHistory] = useState<Page[]>([])
  const [catalogueState, setCatalogueState] = useState<CatalogueUiState>({
    search: '',
    category: 'All Products',
    sort: 'featured',
  })
  const scrollPositions = useRef<Partial<Record<Page, number>>>({})
  const catalogueApplication = initialCatalogueGroup
    ? getCatalogueApplication(initialCatalogueGroup)
    : undefined
  const viewProduct = useCallback((product: Product, variants?: Product[]) => {
    setSelectedVariants(variants)
    setSelected(product)
  }, [])
  useEffect(() => {
    try {
      const savedCart = JSON.parse(window.localStorage.getItem('weber-store-cart') ?? '[]')
      if (Array.isArray(savedCart)) {
        const productIds = new Set(allProducts.map((product) => product.id))
        setCart(
          savedCart.filter((id): id is number => typeof id === 'number' && productIds.has(id)),
        )
      }
      const savedCurrency = window.localStorage.getItem('weber-store-currency')
      if (savedCurrency === 'USD' || savedCurrency === 'PKR') setCurrency(savedCurrency)
    } catch {
      window.localStorage.removeItem('weber-store-cart')
    } finally {
      setCartReady(true)
    }
    fetch('/api/reseller/me', {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
      .then((response) =>
        response.ok && response.headers.get('content-type')?.includes('application/json')
          ? response.json()
          : null,
      )
      .then((data) => setReseller(data?.user ?? null))
      .catch(() => setReseller(null))
    const onPopState = () => {
      if (window.location.pathname.startsWith('/catalogue/')) {
        setPage('catalogue')
        return
      }
      const entry = Object.entries(pagePaths).find(([, path]) => path === window.location.pathname)
      if (entry) setPage(entry[0] as Page)
    }
    window.addEventListener('popstate', onPopState)
    const showInteractionGlow = (event: PointerEvent) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const source = event.target
      if (!(source instanceof Element)) return
      const target = source.closest('button, a[href]')
      if (!target) return

      const rect = target.getBoundingClientRect()
      const glow = document.createElement('span')
      glow.className = 'interaction-glow'
      glow.style.left = `${rect.left + rect.width / 2}px`
      glow.style.top = `${rect.top + rect.height / 2}px`
      glow.style.setProperty('--glow-width', `${Math.max(rect.width * 1.9, 110)}px`)
      glow.style.setProperty('--glow-height', `${Math.max(rect.height * 2.8, 90)}px`)
      document.body.appendChild(glow)
      glow.addEventListener('animationend', () => glow.remove(), { once: true })
    }

    document.addEventListener('pointerdown', showInteractionGlow)
    return () => {
      document.removeEventListener('pointerdown', showInteractionGlow)
      window.removeEventListener('popstate', onPopState)
    }
  }, [])
  useEffect(() => {
    if (!cartReady) return
    window.localStorage.setItem('weber-store-cart', JSON.stringify(cart))
  }, [cart, cartReady])
  useEffect(() => {
    window.localStorage.setItem('weber-store-currency', currency)
  }, [currency])
  useEffect(() => {
    if (!cartOpen) return

    const scrollX = window.scrollX
    const scrollY = window.scrollY
    const pathname = window.location.pathname
    const bodyOverflow = document.body.style.overflow
    const rootOverflow = document.documentElement.style.overflow
    const rootOverscrollBehavior = document.documentElement.style.overscrollBehavior

    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    document.documentElement.style.overscrollBehavior = 'none'

    return () => {
      document.body.style.overflow = bodyOverflow
      document.documentElement.style.overflow = rootOverflow
      document.documentElement.style.overscrollBehavior = rootOverscrollBehavior
      if (window.location.pathname === pathname) window.scrollTo(scrollX, scrollY)
    }
  }, [cartOpen])
  useEffect(() => {
    if (!cartConfirmation) return
    const timeout = window.setTimeout(() => setCartConfirmation(''), 2600)
    return () => window.clearTimeout(timeout)
  }, [cartConfirmation])
  const go = (p: Page) => {
    if (p === page) {
      if (p === 'catalogue' && catalogueApplication) window.location.href = '/catalogue'
      return
    }
    scrollPositions.current[page] = window.scrollY
    setNavigationHistory((history) => [...history, page])
    setPage(p)
    window.history.pushState({}, '', pagePaths[p])
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const goBack = () => {
    if (selected) {
      setSelected(null)
      setSelectedVariants(undefined)
      return
    }
    if (cartOpen) {
      setCartOpen(false)
      return
    }
    if (catalogueApplication && page === 'catalogue') {
      window.location.href = '/catalogue'
      return
    }
    if (
      page === 'story' &&
      (navigationHistory.length > 0 || document.referrer.startsWith(window.location.origin))
    ) {
      setNavigationHistory((history) => history.slice(0, -1))
      window.history.back()
      return
    }

    const previousPage = navigationHistory.at(-1)
    if (!previousPage) {
      if (page !== 'home') {
        scrollPositions.current[page] = window.scrollY
        setPage('home')
        window.history.pushState({}, '', '/')
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
      return
    }

    scrollPositions.current[page] = window.scrollY
    setNavigationHistory((history) => history.slice(0, -1))
    setPage(previousPage)
    requestAnimationFrame(() => {
      window.scrollTo({ top: scrollPositions.current[previousPage] ?? 0, behavior: 'smooth' })
    })
  }
  const add = (id: number, quantity = 1) => {
    const product = allProducts.find((candidate) => candidate.id === id)
    if (!product) return
    const safeQuantity = Math.max(1, Math.floor(quantity))
    setCart((current) => [...current, ...Array.from({ length: safeQuantity }, () => id)])
    setCartConfirmation(
      `${safeQuantity > 1 ? `${safeQuantity} × ` : ''}${product.name} added to cart`,
    )
  }
  const content = useMemo(() => {
    if (page === 'checkout') {
      const quantities = cart.reduce<Record<number, number>>((map, id) => {
        map[id] = (map[id] ?? 0) + 1
        return map
      }, {})
      const lines = Object.entries(quantities)
        .map(([id, quantity]) => {
          const product = allProducts.find((candidate) => candidate.id === Number(id))
          if (!product) return null
          const unitPrice = currency === 'PKR' ? product.price * 280 : product.price
          const pricing = calculateResellerLine({ reseller, unitPrice, quantity, currency })
          return {
            product,
            quantity,
            unitPrice,
            subtotal: pricing.subtotal,
            discount: pricing.discountAmount,
            total: pricing.total,
          }
        })
        .filter((line): line is NonNullable<typeof line> => Boolean(line))
      return <CheckoutFlow lines={lines} currency={currency} reseller={reseller} />
    }
    if (page === 'payment') return <PaymentFlow />
    if (page === 'paymentSuccess') return <PaymentSuccessFlow />
    if (page === 'catalogue')
      return catalogueApplication ? (
        <ApplicationPlans
          application={catalogueApplication}
          currency={currency}
          add={add}
          view={viewProduct}
          reseller={reseller}
        />
      ) : (
        <Catalogue
          currency={currency}
          add={add}
          view={viewProduct}
          state={catalogueState}
          setState={setCatalogueState}
          reseller={reseller}
        />
      )
    if (page === 'services') return <Services go={go} />
    if (page === 'development') return <DevelopmentPage />
    if (page === 'reviews') return <CustomerReviewsPage />
    if (page === 'process') return <Process go={go} />
    if (page === 'story') return <OurStoryPage go={go} onViewProduct={viewProduct} />
    if (page === 'about') return <About go={go} />
    if (page === 'contact') return <Contact go={go} />
    if (page === 'bulk') return <Bulk />
    if (page === 'track') return <Track />
    if (page === 'guide') return <CustomerGuide />
    if (page === 'privacy') return <PrivacyPolicyPage />
    return <Home currency={currency} add={add} view={viewProduct} go={go} />
  }, [page, currency, catalogueState, reseller, catalogueApplication, cart, viewProduct])
  const floatingWhatsAppUrl =
    selected?.brand === 'Microsoft Keys'
      ? `https://wa.me/923098367805?text=${encodeURIComponent(
          `Hello Weber Store! I need information about ${selected.name}.`,
        )}`
      : WHATSAPP_URL
  return (
    <div className="app">
      <Header
        page={page}
        go={go}
        cartCount={cart.length}
        openCart={() => setCartOpen(true)}
        currency={currency}
        setCurrency={setCurrency}
        reseller={reseller}
      />
      <div
        key={`${page}-${initialCatalogueGroup ?? ''}`}
        role="main"
        className={`page-transition ${page === 'about' ? 'page-transition-about-edit' : ''}`}
      >
        {page !== 'home' && (
          <div className="back-navigation-slot page-shell">
            <BackButton onClick={goBack} />
          </div>
        )}
        {content}
      </div>
      <Footer go={go} />
      <a
        className="floating-whatsapp"
        href={floatingWhatsAppUrl}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat with us on WhatsApp"
      >
        <Icon name="whatsapp" size={22} />
        <span>Chat with us</span>
      </a>
      {selected && (
        <ProductDetail
          product={selected}
          variants={selectedVariants}
          currency={currency}
          detailsById={productDetails}
          reseller={reseller}
          onClose={() => {
            setSelected(null)
            setSelectedVariants(undefined)
          }}
          onAdd={(productId, quantity) => add(productId, quantity)}
        />
      )}
      {cartOpen && (
        <CartDrawer
          ids={cart}
          detailsById={productDetails}
          close={() => setCartOpen(false)}
          remove={(id) => setCart((c) => c.filter((item) => item !== id))}
          setQuantity={(id, quantity) =>
            setCart((current) => [
              ...current.filter((item) => item !== id),
              ...Array.from({ length: quantity }, () => id),
            ])
          }
          currency={currency}
          reseller={reseller}
          checkout={async () => {
            setCartOpen(false)
            go('checkout')
          }}
        />
      )}
      <div
        className={`cart-confirmation ${cartConfirmation ? 'visible' : ''}`}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <span>
          <Icon name="check" size={15} />
        </span>
        <div>
          <b>Added to Cart Successfully!</b>
          <small>{cartConfirmation}</small>
        </div>
        <button onClick={() => setCartOpen(true)}>View cart</button>
      </div>
    </div>
  )
}
