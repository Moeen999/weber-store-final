import { redirect } from 'next/navigation'
import { ResellerAccount } from '@/components/ResellerAccount'
import { ResellerShell } from '@/components/ResellerShell'
import { getCurrentReseller } from '@/lib/reseller-session'

export default async function ResellerAccountPage() {
  const user = await getCurrentReseller()
  if (!user) redirect('/reseller/login')
  return (
    <ResellerShell>
      <ResellerAccount
        user={{
          fullName: user.fullName,
          businessName: user.businessName,
          email: user.email,
          resellerId: user.resellerId ?? '',
          whatsappNumber: user.whatsappNumber,
          country: user.country,
          website: user.website,
        }}
      />
    </ResellerShell>
  )
}
