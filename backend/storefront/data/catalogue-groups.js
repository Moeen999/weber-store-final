// Generated from frontend/src/data/catalogue-groups.ts by `npm run sync:storefront` — edit the storefront's file, not this one.
import { catalogueProducts,              } from './catalogue.js'

                                         
            
              
              
                 
                     
                  
                      
                     
                                
                       
                
                
                    
                                 
                          
 

                              
                                                                   
                                         

const applicationDetails         
         
                                                                                
                                                                             
  = {
  linkedin: {
    name: 'LinkedIn',
    heading: 'LinkedIn Premium & Professional Plans',
    description:
      'Explore all available LinkedIn subscriptions and professional solutions at Weber Store.',
    slug: 'linkedin',
  },
  nordvpn: {
    name: 'NordVPN',
    heading: 'NordVPN Plans',
    description: 'Explore all available NordVPN subscription durations at Weber Store.',
    slug: 'nordvpn',
  },
  higgsfield: {
    name: 'Higgsfield',
    heading: 'Higgsfield Plans',
    description: 'Explore all available Higgsfield creative AI plans at Weber Store.',
    slug: 'higgsfield',
  },
  capcut: {
    name: 'CapCut',
    heading: 'CapCut Pro Plans',
    description: 'Explore all available CapCut individual and team plans at Weber Store.',
    slug: 'capcut',
  },
  spotify: {
    name: 'Spotify Premium',
    heading: 'Spotify Premium Plans',
    description: 'Explore all available Spotify Premium subscription durations at Weber Store.',
    slug: 'spotify',
  },
  youtube: {
    name: 'YouTube Premium',
    heading: 'YouTube Premium Plans',
    description: 'Explore all available YouTube Premium subscription durations at Weber Store.',
    slug: 'youtube-premium',
  },
  autodesk: {
    name: 'Autodesk',
    heading: 'Autodesk Plans',
    description: 'Explore all available Autodesk applications and panel options at Weber Store.',
    slug: 'autodesk',
  },
  adobe: {
    name: 'Adobe Creative Cloud',
    heading: 'Adobe Creative Cloud Plans',
    description: 'Explore all available Adobe Creative Cloud plans at Weber Store.',
    slug: 'adobe',
  },
  microsoftkeys: {
    name: 'Microsoft Keys',
    heading: 'Microsoft Keys, Office & Windows',
    description:
      'Explore Microsoft 365, Office, Windows and professional Microsoft software activation products.',
    slug: 'microsoft-keys',
    itemLabel: 'Products',
    cardDescription:
      'Explore Microsoft 365, Office, Windows and professional Microsoft software activation products.',
  },
}

const normalizeApplication = (value        ) => value.toLowerCase().replace(/[^a-z0-9]/g, '')

const toSlug = (value        ) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const applicationIdentity = (product         ) => {
  // Adobe Creative Cloud and Adobe Express are separate applications.
  if (product.brand === 'Adobe') {
    return product.name.startsWith('Adobe Creative Cloud') ? 'adobe' : `adobe-${product.id}`
  }
  return normalizeApplication(product.brand ?? product.name)
}

/* Every structure below is filled in by `rebuildGroups()`: once here for the
   built-in catalogue, and again whenever `applyCatalogueGroups()` runs. */

export const catalogueApplicationGroups                              = []
export const catalogueListings                     = []
const groupedProductIds = new Set        ()
const applicationByFirstProductId = new Map                                   ()

function rebuildGroups() {
  const productsByApplication = new Map                   ()
  for (const product of catalogueProducts) {
    const identity = applicationIdentity(product)
    const current = productsByApplication.get(identity) ?? []
    current.push(product)
    productsByApplication.set(identity, current)
  }

  catalogueApplicationGroups.splice(
    0,
    catalogueApplicationGroups.length,
    ...Array.from(productsByApplication)
      .filter(([, products]) => products.length > 1)
      .map(([id, products]) => {
        const firstProduct = products[0]
        const representativeProduct =
          id === 'microsoftkeys'
            ? { ...firstProduct, id: -161, name: 'Microsoft Keys' }
            : firstProduct
        const details = applicationDetails[id] ?? {
          name: representativeProduct.brand ?? representativeProduct.name,
          heading: `${representativeProduct.brand ?? representativeProduct.name} Plans`,
          description: `Explore all available ${representativeProduct.brand ?? representativeProduct.name} plans at Weber Store.`,
          slug: toSlug(representativeProduct.brand ?? representativeProduct.name),
        }
        const categories = [...new Set(products.map((product) => product.category))]

        return {
          id,
          ...details,
          category: representativeProduct.category,
          categories,
          products,
          representativeProduct,
          startingPrice: Math.min(...products.map((product) => product.price)),
          rating: Math.max(...products.map((product) => product.rating ?? 0)),
          sortId: Math.min(...products.map((product) => product.id)),
          searchText: [
            details.name,
            representativeProduct.brand,
            ...products.flatMap((product) => [
              product.name,
              product.duration,
              product.category,
              product.badge,
            ]),
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase(),
          itemLabel: details.itemLabel ?? 'Plans',
          ...(details.cardDescription ? { cardDescription: details.cardDescription } : {}),
        }
      }),
  )
  catalogueApplicationGroups.sort((a, b) => a.sortId - b.sortId)

  groupedProductIds.clear()
  for (const application of catalogueApplicationGroups) {
    for (const product of application.products) groupedProductIds.add(product.id)
  }
  applicationByFirstProductId.clear()
  for (const application of catalogueApplicationGroups) {
    applicationByFirstProductId.set(application.sortId, application)
  }

  catalogueListings.splice(
    0,
    catalogueListings.length,
    ...catalogueProducts.flatMap                  ((product)                     => {
      if (!groupedProductIds.has(product.id)) return [{ type: 'product', product }]
      const application = applicationByFirstProductId.get(product.id)
      return application ? [{ type: 'application', application }] : []
    }),
  )
}

/** Re-derives the application groups (and the catalogue listing) from the live catalogue. */
export function applyCatalogueGroups() {
  rebuildGroups()
}

rebuildGroups()

export function getCatalogueApplication(slug        ) {
  return catalogueApplicationGroups.find((application) => application.slug === slug)
}

export function matchesCatalogueSearch(searchText        , query        ) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return terms.every((term) => searchText.includes(term))
}
