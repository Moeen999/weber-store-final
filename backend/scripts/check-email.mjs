// Checks the SMTP settings in backend/.env end to end: sends one test email to
// NOTIFY_EMAIL through the same code the store uses for its notifications.
//
//   cd backend && npm run check:email
import { emailConfigured, env } from '../src/config/env.js'
import { sendEmail, verifyEmailTransport } from '../src/lib/email.js'

if (!emailConfigured()) {
  console.error(
    'Email is not configured. Fill SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and MAIL_FROM in backend/.env.',
  )
  process.exit(1)
}

console.log(`Connecting to ${env.smtp.host}:${env.smtp.port} as ${env.smtp.user} …`)
if (!(await verifyEmailTransport())) {
  console.error(
    '\nCould not sign in to the SMTP account. For Gmail: use an app password (16 letters, no spaces), not the normal password.',
  )
  process.exit(1)
}
console.log('Signed in — sending a test email …')

const result = await sendEmail({
  to: env.notifyEmail,
  subject: 'Weber Store — email is working',
  html: '<p>This is a test from the Weber Store API. If you can read this, order and payment notifications will arrive.</p><p style="color:#888;font-size:12px">Weber Store · It\'s a Game of Trust</p>',
  text: "This is a test from the Weber Store API. If you can read this, order and payment notifications will arrive. — Weber Store · It's a Game of Trust",
})

if (result.sent) {
  console.log(`Sent — check the inbox of ${env.notifyEmail} (and its spam folder the first time).`)
} else {
  console.error('The test email could not be sent. See the error above.')
  process.exit(1)
}
