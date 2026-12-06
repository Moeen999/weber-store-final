'use client'

import Image from 'next/image'
import { Lustria } from 'next/font/google'
import { catalogueProducts, type Product } from '@/data/catalogue'
import { getProductImage } from '@/data/product-images'

const lustria = Lustria({
  subsets: ['latin'],
  weight: '400',
})

type StoryPage = 'catalogue' | 'contact' | 'development' | 'reviews'

type ShowcaseItem = {
  id: number
  label: string
  href?: string
}

type ShowcaseGroup = {
  title: string
  items: ShowcaseItem[]
}

const timeline = [
  {
    year: '2021',
    title: 'The Beginning',
    copy: [
      'Our journey in the digital products industry began with a vision to simplify access to premium digital tools and online subscriptions.',
      'We recognized that digital products were becoming increasingly important for creativity, productivity, education, and professional development.',
      'Our early focus was on understanding how people discover digital solutions and what makes a digital shopping experience clear and convenient.',
    ],
  },
  {
    year: '2022',
    title: 'Building Our Foundation',
    copy: [
      'In 2022, our focus centered on understanding customer expectations, product accessibility, and the importance of transparent communication.',
      'We explored how clearer product information, straightforward subscription options, and customer-focused service could help create a more dependable digital marketplace.',
      "These principles became an important part of Weber's developing brand identity.",
    ],
  },
  {
    year: '2023',
    title: 'Embracing Innovation',
    copy: [
      'As digital technology continued to evolve, so did our vision.',
      'Creative software, professional platforms, online learning tools, and emerging AI technologies highlighted new possibilities for digital productivity.',
      "Weber's direction increasingly reflected the importance of helping customers discover modern tools that support creativity, learning, business, and professional growth.",
    ],
  },
  {
    year: '2024',
    title: 'Improving the Customer Experience',
    copy: [
      'Our attention turned toward making the digital shopping experience more informative, convenient, and customer-focused.',
      'Clear product descriptions, understandable subscription durations, useful activation guidance, and a well-organized catalogue became central to the experience we wanted to create.',
      'We continued developing our vision of a marketplace where digital products feel easier to explore.',
    ],
  },
  {
    year: '2025',
    title: 'Strengthening Our Vision',
    copy: [
      'In 2025, we continued shaping our long-term direction around quality, security, reliability, and customer confidence.',
      'We recognized the importance of offering a thoughtfully organized selection of digital products while maintaining clear communication about features, subscriptions, and activation requirements.',
      'Our goal remained consistent: to make the digital shopping experience simpler and more professional.',
    ],
  },
  {
    year: '2026',
    title: 'Moving Forward',
    copy: [
      'Today, Weber continues to focus on the evolving needs of digital customers.',
      'We expanded our expertise in website development, web and mobile applications, UI/UX design, front-end and back-end development, and custom software solutions.',
      'This continued growth reflects our commitment to innovation, digital transformation, and delivering comprehensive technology solutions to individuals, businesses, agencies, and organisations',
    ],
  },
]

const values = [
  {
    icon: 'quality',
    title: 'Quality',
    copy: [
      'Quality is central to the way we approach digital products.',
      'We prioritize useful solutions, clear information, and a professional shopping experience.',
      'Our goal is to help customers better understand what they are purchasing and how a digital product can support their needs.',
    ],
  },
  {
    icon: 'security',
    title: 'Security',
    copy: [
      'Security and responsible digital practices matter in every online shopping experience.',
      'We value customer privacy, clear activation guidance, responsible handling of information, and transparent communication.',
      'We aim to encourage safer and more informed digital interactions.',
    ],
  },
  {
    icon: 'reliability',
    title: 'Reliability',
    copy: [
      'Reliability begins with consistency, clear expectations, and dependable communication.',
      'We believe customers should have access to understandable product information and helpful guidance throughout their shopping journey.',
      'Our focus is on building confidence through a professional and customer-centered approach.',
    ],
  },
  {
    icon: 'innovation',
    title: 'Innovation',
    copy: [
      'Digital technology continues to change how people work, create, learn, and communicate.',
      'We embrace this evolution by exploring new tools, improving digital experiences, and adapting to changing customer needs.',
      'Innovation helps shape our vision for a more convenient and accessible digital marketplace.',
    ],
  },
  {
    icon: 'customer',
    title: 'Customer Focus',
    copy: [
      'Customer needs help shape the digital experiences and practical solutions we work toward.',
      'We value clear communication, thoughtful planning, and technology designed around real goals.',
    ],
  },
  {
    icon: 'improvement',
    title: 'Continuous Improvement',
    copy: [
      'Technology and customer expectations continue to evolve.',
      'We keep learning, refining our approach, and improving the value of our digital products and development services.',
    ],
  },
]

const benefits = [
  {
    number: '01',
    title: 'Premium Digital Tools',
    copy: 'Explore digital products for creativity, productivity, professional development, online learning, entertainment, and modern business needs.',
  },
  {
    number: '02',
    title: 'Clear Product Information',
    copy: 'Review product features, subscription durations, available plans, and important details before making a purchasing decision.',
  },
  {
    number: '03',
    title: 'Activation Guidance',
    copy: 'Find helpful product-specific activation information and instructions where available, so you can better understand how your selected subscription works.',
  },
  {
    number: '04',
    title: 'Convenient Shopping',
    copy: 'Discover digital products through a clean, organized, and mobile-friendly catalogue designed to make browsing simpler.',
  },
  {
    number: '05',
    title: 'Customer-Focused Approach',
    copy: 'We aim to support a clearer shopping experience through accessible information, thoughtful communication, and helpful guidance.',
  },
  {
    number: '06',
    title: 'Continuous Improvement',
    copy: 'We remain focused on improving our platform, exploring modern digital tools, and creating a more useful customer experience.',
  },
]

const showcaseGroups: ShowcaseGroup[] = [
  {
    title: 'Professional & Career Tools',
    items: [
      { id: 101, label: 'LinkedIn Premium', href: '/catalogue/linkedin' },
      { id: 105, label: 'LinkedIn Sales Navigator', href: '/catalogue/linkedin' },
      { id: 108, label: 'LinkedIn Recruiter Lite', href: '/catalogue/linkedin' },
    ],
  },
  {
    title: 'Creative & Design Tools',
    items: [
      { id: 116, label: 'Adobe Creative Cloud' },
      { id: 118, label: 'Adobe Express' },
      { id: 117, label: 'Figma' },
      { id: 158, label: 'Canva' },
      { id: 137, label: 'CapCut', href: '/catalogue/capcut' },
    ],
  },
  {
    title: 'AI & Productivity',
    items: [
      { id: 120, label: 'ChatGPT' },
      { id: 129, label: 'Perplexity' },
      { id: 130, label: 'Cursor' },
      { id: 152, label: 'Notion' },
      { id: 123, label: 'Gamma' },
    ],
  },
  {
    title: 'Security & Privacy',
    items: [{ id: 112, label: 'NordVPN', href: '/catalogue/nordvpn' }],
  },
  {
    title: 'Entertainment & Streaming',
    items: [
      { id: 140, label: 'Spotify', href: '/catalogue/spotify' },
      { id: 145, label: 'YouTube Premium', href: '/catalogue/youtube-premium' },
      { id: 142, label: 'Apple Music' },
      { id: 144, label: 'Netflix' },
    ],
  },
  {
    title: 'Development & Business Tools',
    items: [
      { id: 150, label: 'GitHub' },
      { id: 133, label: 'Railway' },
      { id: 134, label: 'Resend' },
      { id: 160, label: 'n8n' },
    ],
  },
]

const visualProducts = [101, 116, 120, 129, 130, 137, 152, 158]
  .map((id) => catalogueProducts.find((product) => product.id === id))
  .filter((product): product is Product => Boolean(product))

function StoryIcon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    quality: (
      <path d="m12 3 2.7 5.6 6.3.9-4.5 4.3 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.5l6.3-.9L12 3Z" />
    ),
    security: <path d="M12 3 5 6v5c0 4.8 2.9 8 7 10 4.1-2 7-5.2 7-10V6l-7-3Zm-3 9 2 2 4-4" />,
    reliability: <path d="m5 12 4 4L19 6" />,
    innovation: <path d="m13 2-8 12h7l-1 8 8-12h-7l1-8Z" />,
    customer: (
      <>
        <circle cx="12" cy="8" r="3" />
        <path d="M5 20c.8-4 3.1-6 7-6s6.2 2 7 6" />
      </>
    ),
    improvement: (
      <>
        <path d="M4 16v4h4M20 8V4h-4M5.5 18.5A8 8 0 0 0 20 13M18.5 5.5A8 8 0 0 0 4 11" />
      </>
    ),
    arrow: <path d="M5 12h14M14 7l5 5-5 5" />,
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {paths[name]}
    </svg>
  )
}

function LogoTile({ product }: { product: Product }) {
  const image = getProductImage(product)
  if (!image) return null

  return (
    <span className="story-logo-tile">
      <Image src={image.src} alt={image.alt} width={70} height={70} unoptimized />
    </span>
  )
}

function ProductLink({
  item,
  onViewProduct,
}: {
  item: ShowcaseItem
  onViewProduct: (product: Product) => void
}) {
  const product = catalogueProducts.find((candidate) => candidate.id === item.id)
  if (!product) return null
  const image = getProductImage(product)
  if (!image) return null

  const content = (
    <>
      <span>
        <Image src={image.src} alt={image.alt} width={48} height={48} unoptimized />
      </span>
      <b>{item.label}</b>
      <StoryIcon name="arrow" />
    </>
  )

  return item.href ? (
    <a href={item.href} aria-label={`Explore ${item.label} plans`}>
      {content}
    </a>
  ) : (
    <button onClick={() => onViewProduct(product)} aria-label={`View ${item.label}`}>
      {content}
    </button>
  )
}

export default function OurStoryPage({
  go,
  onViewProduct,
}: {
  go: (page: StoryPage) => void
  onViewProduct: (product: Product) => void
}) {
  const scrollToJourney = () => {
    document.getElementById('our-journey')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <main className="story-page">
      <section className="story-hero page-shell">
        <div className="story-hero-copy story-reveal">
          <span className="eyebrow">ESTABLISHED IN 2021</span>
          <h1>
            <em>Our&nbsp;&nbsp;&nbsp;Story</em>
          </h1>
          <p className="story-supporting-headline">Making Premium Digital Experiences Simpler.</p>
          <div className="story-hero-description">
            <p>
              Since 2021, Weber has been working to make premium digital products, subscriptions,
              and professional tools more accessible. Our journey is built on quality, security,
              reliability, and a commitment to creating a better digital shopping experience.
            </p>
            <p>
              We believe discovering useful digital tools should be simple, understanding
              subscription options should be straightforward, and choosing the right digital
              solution should feel convenient and informed.
            </p>
          </div>
          <strong className="story-brand-statement">Quality. Security. Reliability.</strong>
          <div className="story-actions">
            <button className="button button-dark" onClick={() => go('catalogue')}>
              Explore Our Products <StoryIcon name="arrow" />
            </button>
            <button className="button button-outline" onClick={scrollToJourney}>
              Discover Our Journey <StoryIcon name="arrow" />
            </button>
          </div>
        </div>
        <div className="story-hero-year" aria-hidden="true">
          <span>WEBER</span>
          <strong style={{ fontFamily: lustria.style.fontFamily, fontWeight: 400 }}>2021</strong>
          <small>SINCE</small>
        </div>
      </section>

      <section className="story-beginning story-section page-shell story-reveal">
        <div className="story-section-heading">
          <span className="eyebrow">THE BEGINNING</span>
          <small>WEBER / 2021</small>
          <h2>How Our Journey Began in 2021</h2>
        </div>
        <div className="story-prose">
          <p>
            Our story began in 2021 with a simple vision: to make premium digital tools easier to
            discover, understand, and access.
          </p>
          <p>
            As technology transformed the way people create, learn, communicate, and work, we
            recognized the growing importance of convenient and reliable digital solutions.
          </p>
          <p>
            From creative software and professional platforms to productivity applications and
            online subscriptions, digital tools were becoming an essential part of everyday life.
          </p>
          <p>
            We wanted to contribute to a shopping experience where customers could explore useful
            products, understand their features, and make informed decisions with greater
            confidence.
          </p>
          <p>
            That vision became the foundation of Weber — a digital products brand shaped by quality,
            clear communication, security awareness, and reliability.
          </p>
          <p>
            What began as a commitment to simplifying digital access continues to guide the way we
            think about our customers, our products, and our future.
          </p>
        </div>
      </section>

      <section id="our-journey" className="story-timeline-section story-section">
        <div className="page-shell">
          <div className="story-centered-heading story-reveal">
            <span className="eyebrow">2021 — 2026</span>
            <h2>Our Journey Through the Years</h2>
            <p>
              Since 2021, Weber has been shaping its vision as a{' '}
              <strong>digital solutions provider and software house</strong>, combining custom
              software development, innovative technology, premium digital products, and online
              subscriptions to empower businesses and drive digital transformation.
            </p>
          </div>
          <div className="story-timeline">
            {timeline.map((entry, index) => (
              <article className="story-timeline-entry story-reveal" key={entry.year}>
                <div className="story-timeline-marker">
                  <span />
                  <b>{entry.year}</b>
                </div>
                <div className="story-timeline-card">
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <h3>
                    {entry.year} — {entry.title}
                  </h3>
                  {entry.copy.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="story-who story-section page-shell">
        <div className="story-prose story-reveal">
          <span className="eyebrow">WHO WE ARE</span>
          <h2>More Than Just a Digital Store</h2>
          <p />
          <p>
            We focus on helping customers explore useful digital tools for creativity, productivity,
            professional development, learning, entertainment, and modern business needs.
          </p>
          <p>
            Software House & Development Services Custom Website Development, Web & Mobile App
            Development, Custom Software Development, UI/UX Design, E-commerce Development, AI
            Integration & Chatbot Development, Business Automation, API Development & Integration,
            SEO & Digital Optimization, and Software Maintenance & Technical Support.
          </p>
          <p>
            We understand that choosing the right digital product involves more than simply
            comparing prices.
          </p>
          <p>
            Customers also want to understand what a subscription includes, how long it lasts, how
            activation works, and whether it meets their needs.
          </p>
          <p>
            That is why we aim to provide a more informative and convenient digital shopping
            experience.
          </p>
          <p>
            At Weber, we believe technology should support progress, simplify everyday tasks, and
            help people achieve more.
          </p>
          <strong>Digital tools for the way we create, work, learn, and grow.</strong>
        </div>
        <div
          className="story-logo-constellation story-reveal"
          aria-label="Applications available at Weber Store"
        >
          <Image
            className="story-weber-mark"
            src="/assets/weber-symbol.webp"
            alt="Weber symbol"
            width={298}
            height={205}
            unoptimized
          />
          {visualProducts.map((product) => (
            <LogoTile product={product} key={product.id} />
          ))}
        </div>
      </section>

      <section className="story-mission-section story-section">
        <div className="page-shell">
          <div className="story-centered-heading story-reveal">
            <span className="eyebrow">OUR DIRECTION</span>
            <h2>Our Mission &amp; Vision</h2>
            <p>
              The direction behind Weber is guided by a simple belief: useful digital products
              should be easier to explore, understand, and access.
            </p>
          </div>
          <div className="story-mission-grid">
            <article className="story-mission-card story-reveal">
              <span>01</span>
              <h3>Our Mission</h3>
              <p>
                To simplify access to premium digital products and subscriptions through a
                convenient, transparent, and customer-focused shopping experience.
              </p>
              <p>
                To deliver innovative software development services and premium digital products
                that empower businesses, enhance productivity, and accelerate digital
                transformation.
              </p>
              <p>
                Through clear communication and continuous improvement, we strive to create an
                experience built around convenience, quality, and customer confidence.
              </p>
              <p>
                To provide accessible digital products and practical software development solutions
                that help individuals and businesses work, create, and grow.
              </p>
            </article>
            <article className="story-mission-card story-mission-card-dark story-reveal">
              <span>02</span>
              <h3>Our Vision</h3>
              <p>
                To build a trusted digital destination where customers can confidently explore
                useful tools for creativity, productivity, learning, and professional growth.
              </p>
              <p>
                We envision a digital marketplace that combines thoughtful product selection,
                understandable information, modern technology, and customer-focused experiences.
              </p>
              <p>
                To become a globally recognised software house and digital solutions provider,
                driving technological innovation, business growth, and digital excellence
              </p>
              <p>
                To grow as a trusted digital solutions brand offering both premium digital tools and
                innovative development services.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="story-development story-section page-shell">
        <div className="story-section-heading story-reveal">
          <span className="eyebrow">OUR EXPANDING VISION</span>
          <h2>Growing Beyond Digital Products</h2>
        </div>
        <div className="story-prose story-reveal">
          <p>
            Our journey began in 2021 with a focus on digital products, premium subscriptions, and
            helping customers access useful digital tools. As we continue to grow, our vision
            extends beyond providing digital subscriptions. Weber Store is also developing its
            presence in software development and digital technology solutions.
          </p>
          <p>
            From professional business websites and e-commerce stores to mobile applications, custom
            software, UI/UX design, and automation, our expanded services reflect a broader
            commitment to supporting the digital needs of individuals and businesses.
          </p>
          <p>
            We believe technology should not only be accessible but also practical, reliable, and
            designed around real goals. By combining digital products with development services,
            Weber Store continues working toward becoming a more complete digital solutions
            destination.
          </p>
          <button className="button button-dark" onClick={() => go('development')}>
            Discover Our Development Services <StoryIcon name="arrow" />
          </button>
        </div>
      </section>

      <section className="story-values story-section page-shell">
        <div className="story-centered-heading story-reveal">
          <span className="eyebrow">WHAT GUIDES US</span>
          <h2>The Values Behind Weber</h2>
          <p>
            Our values influence the experience we aim to create and the standards we work toward
            every day.
          </p>
        </div>
        <div className="story-value-grid">
          {values.map((value, index) => (
            <article className="story-value-card story-reveal" key={value.title}>
              <span className="story-card-number">{String(index + 1).padStart(2, '0')}</span>
              <i />
              <h3>{value.title}</h3>
              {value.copy.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </article>
          ))}
        </div>
      </section>

      <section className="story-benefits story-section">
        <div className="page-shell">
          <div className="story-centered-heading story-reveal">
            <span className="eyebrow">THE WEBER APPROACH</span>
            <h2>Why Choose Weber for Premium Digital Products?</h2>
            <p>
              Choosing a digital subscription should be a clear and convenient experience. At Weber,
              our approach focuses on useful products, understandable information, and
              customer-focused shopping.
            </p>
          </div>
          <div className="story-benefit-grid">
            {benefits.map((benefit) => (
              <article className="story-benefit-card story-reveal" key={benefit.title}>
                <span>{benefit.number}</span>
                <h3>{benefit.title}</h3>
                <p>{benefit.copy}</p>
                <i>
                  <StoryIcon name="arrow" />
                </i>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="story-products story-section">
        <div className="page-shell">
          <div className="story-section-heading story-reveal">
            <span className="eyebrow">OUR DIGITAL WORLD</span>
            <h2>Digital Tools for Creativity, Productivity &amp; Growth</h2>
            <p>
              Discover premium digital products and subscription categories designed to support
              modern digital needs.
            </p>
            <p>
              From creative applications and AI-powered tools to professional software and
              entertainment subscriptions, Weber brings together digital solutions for different
              goals and interests.
            </p>
          </div>
        </div>
        <div className="story-product-scroller">
          <div className="story-product-rail">
            {showcaseGroups.map((group) => (
              <article className="story-product-group" key={group.title}>
                <span>{String(showcaseGroups.indexOf(group) + 1).padStart(2, '0')}</span>
                <h3>{group.title}</h3>
                <div>
                  {group.items.map((item) => (
                    <ProductLink item={item} onViewProduct={onViewProduct} key={item.label} />
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="story-message story-section">
        <div className="story-message-inner page-shell story-reveal">
          <span className="story-quote-mark" aria-hidden="true">
            “
          </span>
          <span className="eyebrow">A MESSAGE FROM WEBER</span>
          <h2>A Message From Our Team</h2>
          <blockquote>
            <p>
              When our journey began in 2021, we believed premium digital experiences should be
              simpler, clearer, and more convenient.
            </p>
            <p>
              We saw how technology was creating new opportunities for creators, students,
              professionals, and businesses.
            </p>
            <p>
              We also understood that finding the right digital tools could sometimes feel
              complicated.
            </p>
            <p>That belief continues to inspire our direction today.</p>
            <p>
              At Weber, we aim to build more than a digital store. We want to create an experience
              shaped by quality, security, reliability, and customer confidence.
            </p>
            <p>
              We believe every useful digital tool has the potential to support a new idea, a better
              workflow, a learning opportunity, or an important professional goal.
            </p>
            <p>
              As we continue moving forward, we remain committed to improving how customers
              discover, understand, and explore digital solutions.
            </p>
            <p>Thank you for being part of the Weber journey.</p>
          </blockquote>
          <strong>— Team Weber</strong>
        </div>
      </section>

      <section className="story-future story-section page-shell">
        <div className="story-future-visual story-reveal" aria-hidden="true">
          <span>2021</span>
          <i>→</i>
          <strong>FUTURE</strong>
        </div>
        <div className="story-prose story-reveal">
          <span className="eyebrow">WHAT COMES NEXT</span>
          <h2>Building the Future of Digital Experiences</h2>
          <p>Our story began in 2021, but our vision continues to grow.</p>
          <p>
            As technology evolves, new digital tools are transforming creativity, communication,
            education, productivity, and professional development.
          </p>
          <p>
            Weber aims to keep pace with these changes by exploring useful digital solutions and
            improving the way customers interact with our platform.
          </p>
          <p>
            We want to make product discovery more convenient, subscription information more
            understandable, and digital shopping more customer-focused.
          </p>
          <p>
            Our future direction is guided by innovation, quality, security, reliability, and
            continuous improvement.
          </p>
          <p>
            We look forward to continuing this journey while building a more thoughtful experience
            for people who rely on digital tools every day.
          </p>
          <strong>Since 2021. Growing With Purpose.</strong>
        </div>
      </section>

      <section className="story-final-cta page-shell story-reveal">
        <span className="eyebrow">WEBER — SINCE 2021</span>
        <h2>Our Story Continues With You</h2>
        <p>
          Explore Weber&apos;s premium digital products, creative tools, professional solutions, and
          online subscriptions.
        </p>
        <p>
          Whether you are looking for tools to create, learn, work, or grow, discover the digital
          solutions available at Weber Store.
        </p>
        <div className="story-actions">
          <button className="button button-light" onClick={() => go('catalogue')}>
            Explore Digital Products <StoryIcon name="arrow" />
          </button>
          <button className="button button-outline" onClick={() => go('contact')}>
            Contact Weber <StoryIcon name="arrow" />
          </button>
        </div>
        <strong>Discover. Create. Grow. With Weber.</strong>
        <small>Built on Quality. Strengthened by Security. Driven by Reliability.</small>
      </section>
      <section className="story-reviews-reference page-shell story-reveal">
        <div>
          <span className="eyebrow">CUSTOMER FEEDBACK</span>
          <h2>Real experiences help shape what comes next.</h2>
          <p>
            We value customer feedback and use real experiences to continuously improve our digital
            products and development services.
          </p>
        </div>
        <button className="button button-dark" onClick={() => go('reviews')}>
          Read Customer Reviews <StoryIcon name="arrow" />
        </button>
      </section>
    </main>
  )
}
