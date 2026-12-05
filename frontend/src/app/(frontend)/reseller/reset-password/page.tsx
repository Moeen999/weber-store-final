import { Suspense } from 'react'
import { ResellerResetForm } from '@/components/ResellerResetForm'
import { ResellerShell } from '@/components/ResellerShell'

export default function ResetPasswordPage() {
  return (
    <ResellerShell compact>
      <div className="reseller-page-head">
        <span className="eyebrow">Account Security</span>
        <h1>Reset Your Password</h1>
        <p>Choose a strong new password for your reseller account.</p>
      </div>
      <Suspense>
        <ResellerResetForm />
      </Suspense>
    </ResellerShell>
  )
}
