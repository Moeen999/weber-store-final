import StoreApp, { type Page } from '@/components/StoreApp'
import { getPublishedProductDetails } from '@/lib/product-fulfillment'

export default async function Storefront({
  initialPage = 'home',
  initialCatalogueGroup,
}: {
  initialPage?: Page
  initialCatalogueGroup?: string
}) {
  const productDetails = await getPublishedProductDetails()

  return (
    <StoreApp
      initialPage={initialPage}
      initialCatalogueGroup={initialCatalogueGroup}
      productDetails={productDetails}
    />
  )
}
