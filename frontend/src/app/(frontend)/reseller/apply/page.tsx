import { ResellerApplyForm } from '@/components/ResellerApplyForm'
import { ResellerShell } from '@/components/ResellerShell'

export default function ResellerApplyPage() {
  return (
    <ResellerShell>
      <div className="reseller-page-head">
        <span className="eyebrow">Reseller Program</span>
        <h1>Become a Weber Store Reseller</h1>
        <p>Create your active reseller account and access exclusive bulk pricing immediately.</p>
        <p className="reseller-page-login">Already registered?</p>
      </div>
      <ResellerApplyForm />
    </ResellerShell>
  )
}
