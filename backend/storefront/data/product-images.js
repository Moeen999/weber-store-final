// Generated from frontend/src/data/product-images.ts by `npm run sync:storefront` — edit the storefront's file, not this one.
                                             

/**
 * Product image assets uploaded through the Figma Make project.
 *
 * 1. Upload a PNG, JPG, JPEG, or WebP file to `public/assets`.
 * 2. Add its public path to `byBrand` to update every duration for that app.
 * 3. Add a path to `byProductId` when one product variant needs different artwork.
 *
 * Brand keys are lowercase and ignore spaces and punctuation. For example,
 * "NordVPN" becomes "nordvpn" and "Wispr Flow" becomes "wisprflow".
 */
                           
                                 
                                     
 

export const productImageAssets                     = {
  byBrand: {
    amazon: '/assets/product-logos/amazon.svg',
    apple: '/assets/product-logos/apple.svg',
    autodesk: '/assets/product-logos/autodesk.svg',
    bolt: '/assets/product-logos/bolt.svg',
    brainfm: '/assets/product-logos/brainfm.webp',
    canva: '/assets/product-logos/canva.webp',
    capcut: '/assets/product-logos/capcut.svg',
    coursera: '/assets/product-logos/coursera.svg',
    cursor: '/assets/product-logos/cursor.svg',
    duolingo: '/assets/product-logos/duolingo.svg',
    figma: '/assets/product-logos/figma.svg',
    framer: '/assets/product-logos/framer.svg',
    gamma: '/assets/product-logos/gamma.webp',
    github: '/assets/product-logos/github.svg',
    granola: '/assets/product-logos/granola.webp',
    gumloop: '/assets/product-logos/gumloop.webp',
    higgsfield: '/assets/product-logos/higgsfield.svg',
    hostinger: '/assets/product-logos/hostinger.svg',
    intercom: '/assets/product-logos/intercom.svg',
    linear: '/assets/product-logos/linear.svg',
    linkedin: '/assets/product-logos/linkedin.svg',
    magicpattern: '/assets/product-logos/magicpattern.webp',
    microsoft: '/assets/product-logos/microsoft.svg',
    microsoftkeys: '/assets/product-logos/microsoft.svg',
    mobbin: '/assets/product-logos/mobbin.webp',
    netflix: '/assets/product-logos/netflix.svg',
    nordvpn: '/assets/product-logos/nordvpn.svg',
    notion: '/assets/product-logos/notion.svg',
    openai: '/assets/product-logos/openai.svg',
    perplexity: '/assets/product-logos/perplexity.svg',
    posthog: '/assets/product-logos/posthog.svg',
    quillbot: '/assets/product-logos/quillbot.webp',
    railway: '/assets/product-logos/railway.svg',
    resend: '/assets/product-logos/resend.svg',
    runway: '/assets/product-logos/runway.svg',
    spotify: '/assets/product-logos/spotify.svg',
    warp: '/assets/product-logos/warp.svg',
    wisprflow: '/assets/product-logos/wisprflow.webp',
    youtube: '/assets/product-logos/youtube.svg',
    n8n: '/assets/product-logos/n8n.svg',
  },
  byProductId: {
    116: '/assets/product-logos/adobe-creative-cloud.svg',
    118: '/assets/product-logos/adobe-express.webp',
    161: '/assets/product-logos/microsoft-365.svg',
    162: '/assets/product-logos/microsoft-365.svg',
    163: '/assets/product-logos/microsoft-365.svg',
    164: '/assets/product-logos/microsoft-office.svg',
    165: '/assets/product-logos/microsoft-outlook.svg',
    166: '/assets/product-logos/microsoft-office.svg',
    167: '/assets/product-logos/microsoft-project.svg',
    168: '/assets/product-logos/microsoft-office.svg',
    169: '/assets/product-logos/microsoft-office.svg',
    170: '/assets/product-logos/microsoft-office.svg',
    171: '/assets/product-logos/microsoft-office.svg',
    172: '/assets/product-logos/microsoft-visio.svg',
    173: '/assets/product-logos/microsoft-word.svg',
    174: '/assets/product-logos/microsoft-visio.svg',
    175: '/assets/product-logos/microsoft-powerpoint.svg',
    176: '/assets/product-logos/microsoft-office.svg',
    177: '/assets/product-logos/windows-11.svg',
    178: '/assets/product-logos/microsoft-access.svg',
    179: '/assets/product-logos/adobe-creative-cloud.svg',
    180: '/assets/product-logos/adobe-creative-cloud.svg',
  },
}

export const normalizeBrand = (brand        ) =>
  brand.toLowerCase().replace(/[^a-z0-9]/g, '')

const builtinByBrand = { ...productImageAssets.byBrand }
const builtinByProductId = { ...productImageAssets.byProductId }

/**
 * Lays the pictures that came with the live catalogue (uploaded through the admin
 * portal) over the built-in artwork — in place, so `getProductImage` picks them
 * up. A brand without built-in artwork uses the first picture uploaded for it.
 */
export function applyProductImages(products            = []) {
  for (const key of Object.keys(productImageAssets.byBrand)) {
    if (!(key in builtinByBrand)) delete productImageAssets.byBrand[key]
  }
  for (const key of Object.keys(productImageAssets.byProductId)) {
    if (!(key in builtinByProductId)) delete productImageAssets.byProductId[Number(key)]
  }
  Object.assign(productImageAssets.byBrand, builtinByBrand)
  Object.assign(productImageAssets.byProductId, builtinByProductId)

  for (const product of products) {
    if (!product.image) continue
    productImageAssets.byProductId[product.id] = product.image
    const brand = normalizeBrand(product.brand ?? '')
    if (brand && !builtinByBrand[brand]) productImageAssets.byBrand[brand] = product.image
  }
}

export function getProductImage(product         ) {
  const productImage = productImageAssets.byProductId[product.id]
  const brandImage = product.brand
    ? productImageAssets.byBrand[normalizeBrand(product.brand)]
    : undefined
  const src = productImage ?? brandImage

  if (!src) return null

  return {
    src,
    alt:
      product.brand === 'Microsoft Keys'
        ? `${product.name} logo`
        : `${product.brand ?? product.name} application`,
  }
}
