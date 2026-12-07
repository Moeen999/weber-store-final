import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Storefront from '@/components/Storefront'
import { catalogueApplicationGroups, getCatalogueApplication } from '@/data/catalogue-groups'
import { loadCatalogue } from '@/lib/server-catalogue'

// The built-in applications are pre-rendered at build time; a brand added through
// the admin portal gets its page rendered on its first visit.
export function generateStaticParams() {
  return catalogueApplicationGroups.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  if (slug !== 'microsoft-keys') return {}

  return {
    title: 'Microsoft Keys, Microsoft Office & Windows | Weber Store',
    description:
      'Explore Microsoft 365 subscriptions, Microsoft Office, Windows 11, Outlook, Word, PowerPoint, Visio, Project and Access digital activation products at Weber Store.',
  }
}

export default async function CatalogueApplicationPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  // The application pages are derived from the products, so load those first.
  await loadCatalogue()
  if (!getCatalogueApplication(slug)) notFound()

  return <Storefront initialPage="catalogue" initialCatalogueGroup={slug} />
}
