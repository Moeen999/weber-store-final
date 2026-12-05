import { ResellerLoginForm } from '@/components/ResellerLoginForm'
import { ResellerShell } from '@/components/ResellerShell'

export default function ResellerLoginPage() {
  return (
    <ResellerShell compact>
      <div className="reseller-page-head">
        <span className="eyebrow">Reseller Access</span>
        <h1>Welcome Back, Reseller</h1>
        <p>Log in to your Weber Store reseller account and access exclusive bulk pricing.</p>
      </div>
      <ResellerLoginForm />
    </ResellerShell>
  )
}
