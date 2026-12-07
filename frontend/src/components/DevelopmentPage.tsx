'use client'

import type { FormEvent, ReactNode } from 'react'
import ReviewPreview from '@/components/ReviewPreview'

type DevelopmentService = {
  title: string
  description: string
  icon: string
  capabilities: string[]
}

const DEVELOPMENT_EMAIL = 'contact.codings@gmail.com'
const DEVELOPMENT_WHATSAPP = '923356886884'

const services: DevelopmentService[] = [
  {
    title: 'Website Design & Development',
    description: 'Professional websites for businesses, startups, organizations, and individuals.',
    icon: 'browser',
    capabilities: [
      'Business and corporate websites',
      'Portfolio and personal branding websites',
      'Landing pages and educational websites',
      'Blog and responsive website development',
      'Website redesign and maintenance',
    ],
  },
  {
    title: 'E-Commerce Website Development',
    description:
      'Complete online shopping experiences designed around customer convenience and business operations.',
    icon: 'cart',
    capabilities: [
      'Custom e-commerce websites and catalogues',
      'Shopping carts and checkout flows',
      'Product, category, account, and order management',
      'Payment gateway integration where supported',
      'Inventory, discount, and promotional systems',
    ],
  },
  {
    title: 'Custom Software Development',
    description: 'Tailored software solutions planned around specific business requirements.',
    icon: 'code',
    capabilities: [
      'Custom business and management software',
      'Workflow automation and customer platforms',
      'Inventory, billing, and invoicing systems',
      'Booking and employee management systems',
      'Business dashboards and web applications',
    ],
  },
  {
    title: 'Mobile App Development',
    description: 'Modern mobile applications for consumer experiences and business operations.',
    icon: 'phone',
    capabilities: [
      'Android, iOS, and cross-platform applications',
      'Business and e-commerce mobile apps',
      'Booking and customer service applications',
      'App interface development and API integration',
      'Application maintenance',
    ],
  },
  {
    title: 'UI/UX Design',
    description: 'User-focused digital product design for clear and intuitive experiences.',
    icon: 'design',
    capabilities: [
      'Website and mobile application UI design',
      'UX research, planning, and wireframing',
      'Interactive prototypes and Figma interfaces',
      'Design systems and user flows',
      'Dashboard interfaces and usability improvements',
    ],
  },
  {
    title: 'Web Application Development',
    description: 'Dynamic web applications for businesses, teams, and online platforms.',
    icon: 'layers',
    capabilities: [
      'Customer portals and admin dashboards',
      'SaaS and subscription-based platforms',
      'Booking systems and membership portals',
      'Learning management and management panels',
      'Data-driven applications',
    ],
  },
  {
    title: 'Backend Development & API Integration',
    description: 'Backend systems and integrations that support reliable modern applications.',
    icon: 'server',
    capabilities: [
      'Server-side application and REST API development',
      'Third-party API integration',
      'Authentication and user management',
      'Database and supported payment integrations',
      'Business logic and backend maintenance',
    ],
  },
  {
    title: 'Database Design & Management',
    description: 'Structured data solutions designed for dependable business applications.',
    icon: 'database',
    capabilities: [
      'Database architecture and relational design',
      'Data modeling and query optimization',
      'Data migration and integration',
      'Backup planning',
      'Data management solutions',
    ],
  },
  {
    title: 'CRM & ERP Solutions',
    description: 'Business management solutions created to improve visibility and operations.',
    icon: 'chart',
    capabilities: [
      'CRM development and customer data management',
      'Sales, lead, and workflow tracking',
      'ERP and inventory modules',
      'Employee management',
      'Reporting dashboards and integrations',
    ],
  },
  {
    title: 'AI & Automation Solutions',
    description: 'Practical automation and AI-powered features for modern business workflows.',
    icon: 'spark',
    capabilities: [
      'AI chatbot and customer support integration',
      'Business process and task automation',
      'AI API integration and smart search',
      'Automated reporting',
      'Document processing workflows',
    ],
  },
  {
    title: 'WordPress & CMS Development',
    description: 'Flexible content management solutions for businesses, publishers, and creators.',
    icon: 'cms',
    capabilities: [
      'WordPress website development',
      'Custom themes and CMS setup',
      'Blog management systems',
      'WooCommerce stores and plugin integration',
      'Website optimization and CMS maintenance',
    ],
  },
  {
    title: 'Shopify & Online Store Solutions',
    description: 'Online commerce setup and customization within the Shopify platform.',
    icon: 'store',
    capabilities: [
      'Shopify store setup and configuration',
      'Storefront and theme customization',
      'Product catalogue and collection management',
      'App integrations and usability improvements',
      'Checkout configuration within platform limitations',
    ],
  },
  {
    title: 'SEO & Website Performance',
    description: 'Technical improvements for website discoverability, structure, and performance.',
    icon: 'search',
    capabilities: [
      'Technical and on-page SEO implementation',
      'SEO-friendly structure, titles, and descriptions',
      'Structured data and sitemap configuration',
      'Page speed and Core Web Vitals improvements',
      'Mobile and image optimization',
    ],
  },
  {
    title: 'Cloud, Hosting & Deployment',
    description: 'Deployment and infrastructure support for websites and web applications.',
    icon: 'cloud',
    capabilities: [
      'Website hosting and domain configuration',
      'SSL and environment configuration',
      'Cloud and application deployment',
      'Hosting migration',
      'Basic maintenance and deployment troubleshooting',
    ],
  },
  {
    title: 'Software Testing & Quality Assurance',
    description: 'Structured quality checks for websites, software, and digital experiences.',
    icon: 'check',
    capabilities: [
      'Functional and responsive testing',
      'Cross-browser and form validation testing',
      'API testing and bug identification',
      'Regression and usability testing',
      'Performance testing',
    ],
  },
  {
    title: 'Website & Software Maintenance',
    description: 'Ongoing technical care that helps digital products remain useful and dependable.',
    icon: 'tools',
    capabilities: [
      'Bug fixes and website updates',
      'Software and performance improvements',
      'Security and compatibility updates',
      'Content updates',
      'Technical troubleshooting',
    ],
  },
  {
    title: 'Cybersecurity & Application Security',
    description: 'Defensive security practices for safer websites and applications.',
    icon: 'shield',
    capabilities: [
      'Secure authentication and access control',
      'Input validation and application security reviews',
      'Secure configuration and HTTPS implementation',
      'Dependency updates and vulnerability remediation',
      'Security best-practice implementation',
    ],
  },
  {
    title: 'Business Automation & Integrations',
    description: 'Connected workflows that reduce repetitive work across business systems.',
    icon: 'flow',
    capabilities: [
      'Email automation and CRM integrations',
      'Officially supported WhatsApp Business integrations',
      'Notification and order automation',
      'Third-party service integrations',
      'Reporting and workflow automation',
    ],
  },
]

const technologyGroups = [
  [
    'Frontend Technologies',
    ['HTML5', 'CSS3', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Tailwind CSS'],
  ],
  ['Backend Technologies', ['Node.js', 'Express.js', 'Python', 'Django', 'Laravel', 'PHP']],
  ['Mobile Development', ['Flutter', 'React Native', 'Android', 'iOS']],
  ['Databases', ['MySQL', 'PostgreSQL', 'MongoDB', 'Firebase', 'Supabase']],
  ['Design & CMS Platforms', ['Figma', 'WordPress', 'WooCommerce', 'Shopify']],
  [
    'Development & Deployment Tools',
    ['Git', 'GitHub', 'Vercel', 'Docker', 'Cloud hosting platforms'],
  ],
] as const

const processSteps = [
  [
    'Discovery & Consultation',
    'We begin by understanding your business, project requirements, goals, target audience, and expected outcomes.',
  ],
  [
    'Planning & Strategy',
    'We define the project scope, key features, technical requirements, timeline, and implementation approach.',
  ],
  [
    'UI/UX Design',
    'We plan intuitive user experiences and create interfaces that align with your business and users.',
  ],
  [
    'Development',
    'We turn approved designs and requirements into functional websites, applications, and software solutions.',
  ],
  [
    'Testing & Quality Review',
    'We review functionality, usability, responsiveness, and important technical requirements before delivery.',
  ],
  [
    'Launch & Support',
    'We assist with deployment, handover, and any separately agreed maintenance or support.',
  ],
] as const

const reasons = [
  ['Tailored to Your Business', 'Solutions planned around your goals and operational needs.'],
  ['User-Focused Design', 'Interfaces designed to make digital experiences simple and intuitive.'],
  [
    'Responsive Experiences',
    'Websites and applications designed for different devices and screen sizes.',
  ],
  ['Scalable Foundations', 'Technical approaches selected with future growth in mind.'],
  ['Transparent Communication', 'Clear discussion of project requirements, scope, and progress.'],
  [
    'End-to-End Project Support',
    'Assistance from initial planning through delivery, with support arrangements agreed per project.',
  ],
] as const

const audiences = [
  'Startups',
  'Small Businesses',
  'Growing Companies',
  'E-Commerce Businesses',
  'Entrepreneurs',
  'Educational Organizations',
  'Service Providers',
  'Agencies',
  'Professionals',
  'Established Enterprises',
]

const projectTypes = [
  'Online Shopping Website',
  'Restaurant Ordering System',
  'Appointment Booking Platform',
  'School Management System',
  'Hospital or Clinic Management System',
  'Real Estate Website',
  'Inventory Management System',
  'Customer Relationship Management Platform',
  'Learning Management System',
  'Subscription-Based Web Application',
  'Mobile Shopping Application',
  'Business Analytics Dashboard',
]

const faqs = [
  [
    'What types of development services do you provide?',
    'We provide a wide range of digital development solutions, including websites, e-commerce platforms, web applications, mobile applications, custom software, UI/UX design, integrations, and maintenance services.',
  ],
  [
    'Can I request a custom website or software application?',
    'Yes. You can contact us with your requirements so we can discuss the scope, features, and suitable development approach.',
  ],
  [
    'Do you develop mobile-friendly websites?',
    'Responsive design can be included in website projects to support mobile, tablet, laptop, and desktop screens.',
  ],
  [
    'How much does a development project cost?',
    'Pricing depends on project complexity, required features, integrations, and development scope. Contact us for a customized quotation.',
  ],
  [
    'How long does development take?',
    'Timelines depend on project requirements and complexity. An estimated schedule can be discussed after reviewing the project scope.',
  ],
  [
    'Can you improve an existing website?',
    'Yes. Website redesign, responsive improvements, performance optimization, feature enhancements, and maintenance can be discussed.',
  ],
  [
    'Do you provide maintenance after launch?',
    'Maintenance and support arrangements can be discussed based on project requirements.',
  ],
  [
    'How can I start a project?',
    'Contact our Development team through email or WhatsApp and share your project idea, required features, and expected timeline.',
  ],
] as const

function DevelopmentIcon({ name, size = 22 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    browser: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M3 8h18M7 6h.01M10 6h.01" />
      </>
    ),
    cart: (
      <>
        <path d="M4 5h2l2 10h9l2-7H7" />
        <circle cx="10" cy="19" r="1" />
        <circle cx="17" cy="19" r="1" />
      </>
    ),
    code: (
      <>
        <path d="m9 8-4 4 4 4M15 8l4 4-4 4M13 5l-2 14" />
      </>
    ),
    phone: (
      <>
        <rect x="7" y="2" width="10" height="20" rx="2" />
        <path d="M10 5h4M11 19h2" />
      </>
    ),
    design: (
      <>
        <path d="M4 20h4L20 8l-4-4L4 16v4ZM13.5 6.5l4 4" />
      </>
    ),
    layers: (
      <>
        <path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5" />
      </>
    ),
    server: (
      <>
        <rect x="3" y="4" width="18" height="6" rx="2" />
        <rect x="3" y="14" width="18" height="6" rx="2" />
        <path d="M7 7h.01M7 17h.01M11 7h7M11 17h7" />
      </>
    ),
    database: (
      <>
        <ellipse cx="12" cy="5" rx="8" ry="3" />
        <path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7" />
      </>
    ),
    chart: (
      <>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </>
    ),
    spark: (
      <>
        <path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2ZM19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z" />
      </>
    ),
    cms: (
      <>
        <path d="M5 4h14v16H5zM5 9h14M9 9v11" />
      </>
    ),
    store: (
      <>
        <path d="M4 10v10h16V10M3 10l2-6h14l2 6M8 20v-6h8v6" />
        <path d="M3 10c0 2 3 2 3 0 0 2 3 2 3 0 0 2 3 2 3 0 0 2 3 2 3 0 0 2 3 2 3 0 0 2 3 2 3 0" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4M8 11h6M11 8v6" />
      </>
    ),
    cloud: (
      <>
        <path d="M7 18h11a4 4 0 0 0 .4-8A7 7 0 0 0 5 9a4.5 4.5 0 0 0 2 9Z" />
      </>
    ),
    check: (
      <>
        <path d="m5 12 4 4L19 6" />
        <circle cx="12" cy="12" r="9" />
      </>
    ),
    tools: (
      <>
        <path d="m14 6 4-4 4 4-4 4M3 21l9-9M7 3l4 4-4 4-4-4 4-4ZM14 14l7 7" />
      </>
    ),
    shield: <path d="M12 3 5 6v5c0 4.8 2.9 8 7 10 4.1-2 7-5.2 7-10V6l-7-3Zm-3 9 2 2 4-4" />,
    flow: (
      <>
        <circle cx="5" cy="6" r="2" />
        <circle cx="19" cy="18" r="2" />
        <path d="M7 6h5a3 3 0 0 1 3 3v6a3 3 0 0 0 3 3M12 3l3 3-3 3" />
      </>
    ),
    arrow: <path d="M5 12h14M14 7l5 5-5 5" />,
    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m4 7 8 6 8-6" />
      </>
    ),
    whatsapp: (
      <>
        <path d="M20.5 11.6a8.4 8.4 0 0 1-12.4 7.3L4 20l1.1-4a8.4 8.4 0 1 1 15.4-4.4Z" />
        <path d="M9 8.2c.2-.4.4-.4.7-.4h.4c.2 0 .4.1.5.4l.7 1.7c.1.3 0 .5-.2.7l-.6.7c-.2.2-.1.4 0 .6.6 1 1.4 1.8 2.5 2.3.2.1.4.1.6-.1l.7-.9c.2-.2.4-.3.7-.2l1.8.9c.3.1.4.3.4.5 0 .3-.2 1.4-.9 1.9-.5.4-1.2.6-2 .4-1.2-.3-2.6-.9-4.1-2.2-1.2-1.1-2-2.4-2.3-3.3-.4-1.2 0-2.4.4-2.9.2-.1.4-.1.7-.1Z" />
      </>
    ),
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

function whatsAppUrl(message: string) {
  return `https://wa.me/${DEVELOPMENT_WHATSAPP}?text=${encodeURIComponent(message)}`
}

function SectionHeading({
  eyebrow,
  title,
  description,
  centered = false,
}: {
  eyebrow: string
  title: string
  description?: string
  centered?: boolean
}) {
  return (
    <div className={`development-section-heading ${centered ? 'centered' : ''}`}>
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  )
}

export default function DevelopmentPage() {
  const projectWhatsApp = whatsAppUrl(
    'Hello Weber Store Development Team! I would like to discuss a software development project. Please share more information about your services.',
  )
  const contactWhatsApp = whatsAppUrl(
    'Hello Weber Store Development Team! I would like more information about your software development services.',
  )

  const submitEnquiry = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const lines = [
      'Hello Weber Store Development Team,',
      '',
      'I would like to discuss a development project.',
      '',
      `Full Name: ${data.get('fullName') ?? ''}`,
      `Email Address: ${data.get('email') ?? ''}`,
      `WhatsApp Number: ${data.get('whatsapp') ?? ''}`,
      `Business Name: ${data.get('businessName') || 'Not provided'}`,
      `Required Service: ${data.get('service') ?? ''}`,
      `Estimated Budget: ${data.get('budget') || 'Not provided'}`,
      `Expected Timeline: ${data.get('timeline') || 'Not provided'}`,
      '',
      'Project Description:',
      String(data.get('description') ?? ''),
    ]
    window.location.href = `mailto:${DEVELOPMENT_EMAIL}?subject=${encodeURIComponent('Project Enquiry — Weber Store Development')}&body=${encodeURIComponent(lines.join('\n'))}`
  }

  return (
    <main className="development-page">
      <section className="development-hero page-shell">
        <div className="development-hero-copy">
          <span className="eyebrow">SOFTWARE DEVELOPMENT &amp; DIGITAL SOLUTIONS</span>
          <h1 className="development-hero-title-lucida">
            <span className="fg-inline-italic">
              <span className="fg-inline-font-normal">
                Building Digital Experiences That Power Your Business
              </span>
            </span>
          </h1>
          <p>
            At Weber Store, we go beyond premium digital products. We also provide professional
            software development and technology solutions designed to help businesses establish a
            strong digital presence, streamline operations, and transform ideas into functional
            digital products. From modern websites and e-commerce platforms to custom software and
            mobile applications, we focus on delivering solutions built around your business goals.
          </p>
          <strong>Your Vision. Our Technology. Your Growth.</strong>
          <div className="development-actions">
            <a className="button button-dark" href="#development-services">
              Explore Our Services <DevelopmentIcon name="arrow" size={17} />
            </a>
            <a
              className="button button-outline"
              href={projectWhatsApp}
              target="_blank"
              rel="noreferrer"
            >
              Discuss Your Project <DevelopmentIcon name="arrow" size={17} />
            </a>
          </div>
        </div>
        <div
          className="development-hero-visual"
          aria-label="Software development interface illustration"
        >
          <span className="development-visual-glow" />
          <div className="development-code-window">
            <div className="development-window-bar">
              <span />
              <span />
              <span />
              <small>weber / digital-solution.tsx</small>
            </div>
            <div className="development-code-lines" aria-hidden="true">
              <span>
                <i>01</i>
                <b>const</b> solution = {'{'}
              </span>
              <span>
                <i>02</i>&nbsp;&nbsp;vision: <em>&apos;your business&apos;</em>,
              </span>
              <span>
                <i>03</i>&nbsp;&nbsp;experience: <em>&apos;responsive&apos;</em>,
              </span>
              <span>
                <i>04</i>&nbsp;&nbsp;technology: <em>&apos;purposeful&apos;</em>,
              </span>
              <span>
                <i>05</i>&nbsp;&nbsp;growth: <b>true</b>
              </span>
              <span>
                <i>06</i>
                {'}'}
              </span>
            </div>
            <div className="development-interface-preview">
              <span />
              <div>
                <i />
                <i />
                <i />
              </div>
            </div>
          </div>
          <span className="development-float-tag development-float-tag-one">WEB</span>
          <span className="development-float-tag development-float-tag-two">APP</span>
          <span className="development-float-tag development-float-tag-three">API</span>
        </div>
      </section>

      <section className="development-intro development-section page-shell">
        <SectionHeading
          eyebrow="WHO WE ARE"
          title="Your Technology Partner for Modern Digital Solutions"
        />
        <div className="development-intro-copy">
          <p>
            Weber Store is expanding its digital offerings to include professional software
            development and IT solutions. Alongside our digital products and subscriptions, we help
            individuals, startups, entrepreneurs, and businesses turn ideas into practical digital
            experiences.
          </p>
          <p>
            Whether you need a professional business website, a custom e-commerce store, a mobile
            application, a business management platform, or a complete digital solution, our
            development services are designed around your needs, usability, scalability, and
            long-term value.
          </p>
        </div>
        <div className="development-highlight-grid">
          {[
            [
              'Business-Focused Solutions',
              'Technology designed around real business requirements.',
            ],
            [
              'Modern Development Practices',
              'Clean architecture, maintainable code, and responsive interfaces.',
            ],
            [
              'Custom Project Planning',
              'Solutions tailored to the features, goals, and scope of each project.',
            ],
            [
              'Ongoing Collaboration',
              'Clear communication throughout planning, development, and delivery.',
            ],
          ].map(([title, copy], index) => (
            <article key={title}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="development-services" className="development-services development-section">
        <div className="page-shell">
          <SectionHeading
            eyebrow="WHAT WE BUILD"
            title="Our Software Development Services"
            description="Explore a wide range of professional software and technology services designed to help businesses build, launch, improve, and maintain their digital presence."
          />
          <div className="development-service-grid">
            {services.map((service, index) => (
              <article className="development-service-card" key={service.title}>
                <div className="development-service-top">
                  <span className="development-service-icon">
                    <DevelopmentIcon name={service.icon} />
                  </span>
                  <small>{String(index + 1).padStart(2, '0')}</small>
                </div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <ul>
                  {service.capabilities.map((capability) => (
                    <li key={capability}>{capability}</li>
                  ))}
                </ul>
                <a
                  href={whatsAppUrl(
                    `Hello Weber Store Development Team! I am interested in your ${service.title} service. Please share more details.`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                >
                  Discuss This Service <DevelopmentIcon name="arrow" size={15} />
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="development-tech development-section page-shell">
        <SectionHeading
          eyebrow="TECHNOLOGIES & PLATFORMS"
          title="Technologies & Platforms for Modern Development"
          description="Modern software solutions are built using technologies selected according to project requirements, performance goals, maintainability, and scalability."
        />
        <div className="development-tech-grid">
          {technologyGroups.map(([group, items], index) => (
            <article key={group}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <h3>{group}</h3>
              <div>
                {items.map((item) => (
                  <small key={item}>{item}</small>
                ))}
              </div>
            </article>
          ))}
        </div>
        <p className="development-disclaimer">
          These technologies and platforms are presented as relevant options for project planning,
          not as claims of certification, partnership, or specialist status.
        </p>
      </section>

      <section className="development-process development-section">
        <div className="page-shell">
          <SectionHeading
            eyebrow="OUR DEVELOPMENT PROCESS"
            title="From Your Idea to a Working Digital Solution"
          />
          <div className="development-process-grid">
            {processSteps.map(([title, copy], index) => (
              <article key={title}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="development-why development-section page-shell">
        <SectionHeading
          eyebrow="WHY WEBER STORE"
          title="Why Choose Weber Store for Your Digital Project?"
        />
        <div className="development-reason-grid">
          {reasons.map(([title, copy], index) => (
            <article key={title}>
              <span>
                <DevelopmentIcon
                  name={['design', 'spark', 'browser', 'layers', 'flow', 'check'][index]}
                />
              </span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="development-audiences development-section">
        <div className="page-shell">
          <SectionHeading
            eyebrow="WHO WE WORK WITH"
            title="Digital Solutions for Every Stage of Business"
            description="Whether you are launching your first website or planning a more advanced software platform, we can discuss a solution tailored to your requirements."
            centered
          />
          <div className="development-audience-list">
            {audiences.map((audience, index) => (
              <span key={audience}>
                <i>{String(index + 1).padStart(2, '0')}</i>
                {audience}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="development-projects development-section page-shell">
        <SectionHeading eyebrow="PROJECT TYPES WE CAN DISCUSS" title="What Can We Build for You?" />
        <div className="development-project-grid">
          {projectTypes.map((project, index) => (
            <article key={project}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <h3>{project}</h3>
              <DevelopmentIcon name="arrow" size={17} />
            </article>
          ))}
        </div>
        <p className="development-disclaimer">
          These are example project types for discussion, not a portfolio of completed client work.
        </p>
      </section>

      <section className="development-faq development-section">
        <div className="page-shell development-faq-layout">
          <SectionHeading
            eyebrow="DEVELOPMENT FAQ"
            title="Questions Before We Begin?"
            description="Clear answers to common questions about planning a software development project with Weber Store."
          />
          <div className="development-faq-list">
            {faqs.map(([question, answer], index) => (
              <details key={question}>
                <summary>
                  <span>
                    {String(index + 1).padStart(2, '0')} — {question}
                  </span>
                  <i>+</i>
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="development-enquiry development-section page-shell">
        <div className="development-enquiry-copy">
          <span className="eyebrow">PROJECT ENQUIRY</span>
          <h2>Tell Us What You Want to Build</h2>
          <p>
            Share the essentials below. Submitting the form opens your email application with the
            project information prefilled for the Development team; it does not claim delivery until
            you send the email.
          </p>
          <div className="development-enquiry-note">
            <DevelopmentIcon name="mail" />
            <span>
              <small>DELIVERY METHOD</small>
              <b>Secure email-compose fallback</b>
            </span>
          </div>
        </div>
        <form className="development-form" onSubmit={submitEnquiry}>
          <div className="development-form-row">
            <label>
              Full Name
              <input name="fullName" required placeholder="Your full name" />
            </label>
            <label>
              Email Address
              <input name="email" required type="email" placeholder="you@example.com" />
            </label>
          </div>
          <div className="development-form-row">
            <label>
              WhatsApp Number
              <input name="whatsapp" required placeholder="+92 000 0000000" />
            </label>
            <label>
              Business Name <small>(optional)</small>
              <input name="businessName" placeholder="Company or brand" />
            </label>
          </div>
          <label>
            Required Service
            <select name="service" required defaultValue="">
              <option value="" disabled>
                Select a development service
              </option>
              {services.map((service) => (
                <option value={service.title} key={service.title}>
                  {service.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Project Description
            <textarea
              name="description"
              required
              rows={6}
              placeholder="Tell us about your idea, users, and required features..."
            />
          </label>
          <div className="development-form-row">
            <label>
              Estimated Budget <small>(optional)</small>
              <input name="budget" placeholder="Your expected range" />
            </label>
            <label>
              Expected Timeline <small>(optional)</small>
              <input name="timeline" placeholder="Preferred launch timing" />
            </label>
          </div>
          <button className="button button-dark" type="submit">
            Send Project Enquiry <DevelopmentIcon name="arrow" size={17} />
          </button>
          <small className="development-form-fallback">
            Opens a prefilled email draft addressed to {DEVELOPMENT_EMAIL}.
          </small>
        </form>
      </section>

      <section className="development-reviews-reference development-section page-shell">
        <div className="development-section-heading">
          <span className="eyebrow">CUSTOMER FEEDBACK</span>
          <h2>Development Experiences Shared by Customers</h2>
          <p>Read genuine, approved feedback connected to Weber Store development services.</p>
        </div>
        <ReviewPreview
          category="development"
          emptyMessage="No approved development-service reviews are available yet. Be the first to share a genuine experience."
        />
        <a className="button button-outline" href="/reviews">
          View Customer Reviews <DevelopmentIcon name="arrow" size={17} />
        </a>
      </section>
      <section className="development-contact page-shell">
        <div>
          <span className="eyebrow">START A CONVERSATION</span>
          <h2>Have a Project in Mind? Let&apos;s Build Something Great.</h2>
          <p>
            Whether you need a professional website, custom software, a mobile application, or a
            complete digital solution, get in touch with our Development team to discuss your
            requirements.
          </p>
        </div>
        <div className="development-contact-actions">
          <a className="button button-light" href={`mailto:${DEVELOPMENT_EMAIL}`}>
            <DevelopmentIcon name="mail" size={18} /> Email Our Development Team
          </a>
          <a
            className="button development-whatsapp-button"
            href={contactWhatsApp}
            target="_blank"
            rel="noreferrer"
          >
            <DevelopmentIcon name="whatsapp" size={18} /> Contact Development on WhatsApp
          </a>
        </div>
        <strong>
          For more information, contact us at{' '}
          <a href={`mailto:${DEVELOPMENT_EMAIL}`}>{DEVELOPMENT_EMAIL}</a> or WhatsApp:{' '}
          <a href={contactWhatsApp} target="_blank" rel="noreferrer">
            +92 3356886884
          </a>
          .
        </strong>
      </section>
    </main>
  )
}
