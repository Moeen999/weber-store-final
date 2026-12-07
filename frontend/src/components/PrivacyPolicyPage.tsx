const STORE_EMAIL = 'weberzstore@gmail.com'
const STORE_WHATSAPP = 'https://wa.me/923098367805'
const DEVELOPMENT_EMAIL = 'contact.codings@gmail.com'
const DEVELOPMENT_WHATSAPP = 'https://wa.me/923356886884'

export default function PrivacyPolicyPage() {
  return (
    <main className="bg-[var(--paper)] text-[var(--ink)]">
      <article className="page-shell max-w-[920px] py-16 md:py-24">
        <header className="border-b border-[var(--line)] pb-10">
          <span className="eyebrow">LEGAL &amp; PRIVACY</span>
          <h1 className="mt-5 max-w-[760px] font-[Manrope] text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.045em]">
            Privacy Policy &amp; Terms and Conditions
          </h1>
          <p className="mt-5 text-sm text-[var(--muted)]">
            <strong className="font-semibold text-[var(--ink)]">Last Updated:</strong>{' '}
            <time dateTime="2026-11-13">November 13, 2026</time>
          </p>
        </header>

        <div className="grid gap-9 pt-10 text-[15px] leading-7 text-[var(--muted)] md:text-base">
          <section aria-labelledby="legal-introduction">
            <h2
              id="legal-introduction"
              className="mb-3 font-[Manrope] text-xl font-semibold text-[var(--ink)]"
            >
              1. Introduction
            </h2>
            <p>
              Welcome to Weber Store. We offer premium digital products, subscriptions, software
              development, and related digital services. By purchasing our products or using our
              services, you agree to the applicable terms on this page. This page also explains how
              we handle your personal information.
            </p>
          </section>

          <section aria-labelledby="legal-information">
            <h2
              id="legal-information"
              className="mb-3 font-[Manrope] text-xl font-semibold text-[var(--ink)]"
            >
              2. Information We Collect
            </h2>
            <p>
              We collect information needed to provide our services, including your name, email
              address, phone or WhatsApp number, order and product details, payment-verification
              information, transaction references, and payment screenshots. Reseller registration,
              customer reviews, and development enquiries may include additional information you
              voluntarily provide, such as business details, account information, project
              requirements, or review content. We may also process essential session and technical
              data for security, rate limiting, account access, shopping carts, and website
              operation.
            </p>
          </section>

          <section aria-labelledby="legal-use">
            <h2
              id="legal-use"
              className="mb-3 font-[Manrope] text-xl font-semibold text-[var(--ink)]"
            >
              3. How We Use Your Information
            </h2>
            <p>
              We use information to process orders, verify payments, deliver products, manage
              reseller accounts, respond to enquiries, moderate reviews, send service emails, and
              protect the website. Private payment details and customer email addresses are not
              published. Information may be processed by providers needed to operate the service,
              including Figma Cloud and Payload for hosting and storage, Resend for transactional
              email, and the payment provider you choose for a manual transfer.
            </p>
          </section>

          <section aria-labelledby="legal-security">
            <h2
              id="legal-security"
              className="mb-3 font-[Manrope] text-xl font-semibold text-[var(--ink)]"
            >
              4. Privacy, Cookies &amp; Security
            </h2>
            <p>
              We use reasonable technical and organizational safeguards, but no online service can
              guarantee absolute security. Payment screenshots are stored privately and restricted
              to authorized administrators. Essential cookies and browser storage support reseller
              sessions, cart preferences, currency selection, and checkout continuity. Weber Store
              does not currently use advertising cookies or analytics tracking. If that changes,
              this policy will be updated. You may contact us to request access, correction, or
              deletion of personal information, subject to applicable legal and operational
              requirements.
            </p>
          </section>

          <section aria-labelledby="legal-products">
            <h2
              id="legal-products"
              className="mb-3 font-[Manrope] text-xl font-semibold text-[var(--ink)]"
            >
              5. Digital Products &amp; Subscriptions
            </h2>
            <p>
              Review each product description, subscription duration, activation method, and
              eligibility requirement before ordering. Availability and activation conditions may
              vary, and some services depend on third-party platforms and their terms. Weber Store
              does not claim official affiliation with third-party brands unless expressly
              authorized.
            </p>
          </section>

          <section aria-labelledby="legal-ai-support">
            <h2
              id="legal-ai-support"
              className="mb-3 font-[Manrope] text-xl font-semibold text-[var(--ink)]"
            >
              6. AI Chat Support
            </h2>
            <p>
              Weber Store uses an AI-powered assistant to answer general questions about products
              and services. Messages submitted through the assistant are sent securely to OpenAI
              through Weber Store&apos;s server to generate a response grounded in published Weber
              Store information. The website does not add chatbot transcripts to customer records by
              default; the visible conversation is retained in session storage in your browser until
              you clear it or end the browser session. OpenAI may process and retain API data
              according to its applicable service terms, account settings, and data policies.
            </p>
            <p className="mt-3">
              Please avoid sharing passwords, one-time codes, payment credentials, or other highly
              sensitive information in chat. The assistant cannot access account-specific orders or
              verify payments. For account-specific matters, contact our support team.
            </p>
          </section>

          <section aria-labelledby="legal-payments">
            <h2
              id="legal-payments"
              className="mb-3 font-[Manrope] text-xl font-semibold text-[var(--ink)]"
            >
              7. Payments, Orders &amp; Refunds
            </h2>
            <p>
              Available manual payment methods may include Bank Transfer, JazzCash, Binance, or
              Easypaisa, as displayed at checkout. Orders are processed after payment information
              and proof have been reviewed. You must provide accurate transaction details and must
              not submit fraudulent or misleading payment proof.
            </p>
            <p className="mt-3">
              Refund, cancellation, and replacement eligibility depends on the applicable product
              terms, product type, delivery or activation status, and review of the reported issue,
              together with applicable consumer-protection requirements. Contact support with your
              order reference and relevant details so the request can be assessed. No universal
              refund deadline or automatic no-refund rule is stated.
            </p>
          </section>

          <section aria-labelledby="legal-reseller">
            <h2
              id="legal-reseller"
              className="mb-3 font-[Manrope] text-xl font-semibold text-[var(--ink)]"
            >
              8. Reseller Program
            </h2>
            <ul className="list-disc space-y-1 pl-5 marker:text-[var(--ink)]">
              <li>1–4 units of the same product variant: regular price.</li>
              <li>5–20 units: automatic 10% discount on eligible items.</li>
              <li>More than 20 units: contact Weber Store for a custom bulk quotation.</li>
            </ul>
            <p className="mt-3">
              Discounts apply only to eligible authenticated reseller accounts. Different product
              variants cannot be combined to meet the quantity requirement.
            </p>
          </section>

          <section aria-labelledby="legal-development">
            <h2
              id="legal-development"
              className="mb-3 font-[Manrope] text-xl font-semibold text-[var(--ink)]"
            >
              9. Development Services
            </h2>
            <p>
              Website, mobile application, e-commerce, and custom software services are subject to
              project-specific requirements, quotations, timelines, payment terms, and written
              agreements where applicable. Scope, revisions, delivery, and ownership of custom
              deliverables should be agreed before work begins.
            </p>
          </section>

          <section aria-labelledby="legal-responsibilities">
            <h2
              id="legal-responsibilities"
              className="mb-3 font-[Manrope] text-xl font-semibold text-[var(--ink)]"
            >
              10. Customer Responsibilities &amp; Reviews
            </h2>
            <p>
              You must provide accurate information, use the website lawfully, and avoid fraud,
              impersonation, harassment, unauthorized access, or disclosure of private information.
              Reviews must reflect genuine experiences. Approved reviews may be displayed publicly
              with the customer&apos;s name, rating, product or service, and review content; private
              email and order-reference information is not displayed.
            </p>
          </section>

          <section aria-labelledby="legal-contact">
            <h2
              id="legal-contact"
              className="mb-3 font-[Manrope] text-xl font-semibold text-[var(--ink)]"
            >
              11. Policy Updates &amp; Contact Information
            </h2>
            <p>
              We may update this page when our services or applicable requirements change. The
              updated version and date will be published here.
            </p>
            <div className="mt-5 grid gap-5 border-l-2 border-[var(--line)] pl-5 sm:grid-cols-2">
              <div>
                <h3 className="mb-2 font-[Manrope] text-sm font-semibold text-[var(--ink)]">
                  Privacy, orders and support
                </h3>
                <a
                  className="block text-[var(--ink)] underline underline-offset-4"
                  href={`mailto:${STORE_EMAIL}`}
                >
                  {STORE_EMAIL}
                </a>
                <a
                  className="mt-1 block text-[var(--ink)] underline underline-offset-4"
                  href={STORE_WHATSAPP}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  +92 3098367805
                </a>
              </div>
              <div>
                <h3 className="mb-2 font-[Manrope] text-sm font-semibold text-[var(--ink)]">
                  Software development enquiries
                </h3>
                <a
                  className="block text-[var(--ink)] underline underline-offset-4"
                  href={`mailto:${DEVELOPMENT_EMAIL}`}
                >
                  {DEVELOPMENT_EMAIL}
                </a>
                <a
                  className="mt-1 block text-[var(--ink)] underline underline-offset-4"
                  href={DEVELOPMENT_WHATSAPP}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  +92 3356886884
                </a>
              </div>
            </div>
          </section>
        </div>
      </article>
    </main>
  )
}
