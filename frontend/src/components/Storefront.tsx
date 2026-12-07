import StoreApp, { type Page } from '@/components/StoreApp'
import { getPublishedProductDetails } from '@/lib/product-fulfillment'
import { loadCatalogue } from '@/lib/server-catalogue'

export default async function Storefront({
  initialPage = 'home',
  initialCatalogueGroup,
}: {
  initialPage?: Page
  initialCatalogueGroup?: string
}) {
  // Products come from the API (database) whenever it is reachable and from the
  // built-in catalogue otherwise. Details are read after it, from whichever is live.
  const catalogue = await loadCatalogue()
  const productDetails = await getPublishedProductDetails()

  return (
    <StoreApp
      initialPage={initialPage}
      initialCatalogueGroup={initialCatalogueGroup}
      productDetails={productDetails}
      catalogue={catalogue}
    />
  )
}
