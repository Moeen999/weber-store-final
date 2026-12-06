'use client'

import Image from 'next/image'
import { type FormEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'

type SupportKind = 'general' | 'development'
type Message = {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  links?: string[]
  support?: { kind: SupportKind; url: string } | null
  failedQuestion?: string
}

const STORAGE_KEY = 'weber-ai-assistant-session-v1'
const WELCOME_MESSAGE = `Hi! 👋 Welcome to Weber Store.

I'm your Weber AI Assistant. I can help you explore our digital products, compare subscriptions, understand our reseller program, learn about development services, and answer questions about ordering and payments.

How can I help you today?`

const initialMessage = (createdAt = ''): Message => ({
  id: 'welcome',
  role: 'assistant',
  content: WELCOME_MESSAGE,
  createdAt,
})

const quickQuestions = [
  ['Explore Products', 'What products and subscriptions are available?'],
  ['Payment Methods', 'What payment methods do you accept and how does payment work?'],
  ['Reseller Discounts', 'How do Weber Store reseller discounts work?'],
  ['Development Services', 'What development services do you provide?'],
  ['Contact Support', 'How can I contact Weber Store support?'],
] as const

const linkLabels: Record<string, string> = {
  '/': 'Homepage',
  '/about': 'About Weber Store',
  '/catalogue': 'Browse Catalogue',
  '/checkout': 'Checkout',
  '/contact': 'Contact Weber Store',
  '/customer-guide': 'Customer Guide',
  '/development': 'Development Services',
  '/our-story': 'Our Story',
  '/payment': 'Payment',
  '/privacy-policy': 'Privacy Policy & Terms',
  '/process': 'How Weber Works',
  '/reseller/apply': 'Become a Reseller',
  '/reseller/login': 'Reseller Login',
  '/reviews': 'Customer Reviews',
  '/services': 'Our Services',
  '/track-order': 'Track Order',
}

function Icon({
  children,
  size = 18,
  className = '',
}: {
  children: ReactNode
  size?: number
  className?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  )
}

function AssistantMark({ size = 20 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M7 9.5A4.5 4.5 0 0 1 11.5 5h1A4.5 4.5 0 0 1 17 9.5v3a4.5 4.5 0 0 1-4.5 4.5h-1a4.5 4.5 0 0 1-4.5-4.5v-3Z" />
      <path d="M9.5 11h.01M14.5 11h.01M9.5 14h5M12 2v3M4 11H2M22 11h-2M8 19l-1.5 2M16 19l1.5 2" />
    </Icon>
  )
}

const timeLabel = (value: string) =>
  new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

const connectionErrorMessage = (message: string) => {
  if (/[\u0600-\u06ff]/u.test(message)) {
    return 'ویبر اے آئی اسسٹنٹ عارضی طور پر جواب مکمل نہیں کر سکا۔ براہ کرم تھوڑی دیر بعد دوبارہ کوشش کریں۔'
  }
  if (
    /\b(kya|kaise|kaisay|kitna|kitni|mujhe|mujhay|chahiye|hai|hain|karna|banwani|qeemat|maloomat|milta)\b/i.test(
      message,
    )
  ) {
    return 'Weber AI Assistant filhal jawab complete nahi kar saka. Barah-e-karam thori dair baad dobara try karein.'
  }
  return 'Weber AI Assistant could not connect right now. Please wait a moment and retry.'
}

export default function WeberAIAssistant() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([initialMessage()])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState('')
  const [hydrated, setHydrated] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const sendingRef = useRef(false)

  useEffect(() => {
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? 'null') as {
        open?: unknown
        messages?: unknown
      } | null
      if (saved && Array.isArray(saved.messages) && saved.messages.length) {
        setMessages(saved.messages.slice(-30) as Message[])
      } else {
        setMessages([initialMessage(new Date().toISOString())])
      }
      if (saved?.open === true) setOpen(true)
    } catch {
      window.sessionStorage.removeItem(STORAGE_KEY)
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ open, messages }))
  }, [hydrated, messages, open])

  useEffect(() => {
    if (!open) return
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, open, sending])

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus(), 180)
  }, [open])

  useLayoutEffect(() => {
    if (!open || !inputRef.current) return
    const textarea = inputRef.current
    textarea.style.height = 'auto'
    const contentHeight = textarea.scrollHeight
    textarea.style.height = `${Math.min(Math.max(contentHeight, 48), 80)}px`
    textarea.style.overflowY = contentHeight > 80 ? 'auto' : 'hidden'
  }, [draft, open])

  const clearChat = () => {
    setMessages([initialMessage(new Date().toISOString())])
    setDraft('')
    setNotice('Conversation cleared.')
    window.setTimeout(() => setNotice(''), 2_000)
  }

  const send = async (question: string, retryMessageId?: string) => {
    const content = question.trim()
    if (!content || sendingRef.current) return
    if (content.length > 1_000) {
      setNotice('Please keep your message under 1,000 characters.')
      return
    }
    setNotice('')
    setDraft('')
    const previousMessages = retryMessageId
      ? messages.filter((message) => message.id !== retryMessageId)
      : messages
    let retriedUserIndex = -1
    if (retryMessageId) {
      for (let index = previousMessages.length - 1; index >= 0; index -= 1) {
        const message = previousMessages[index]
        if (message.role === 'user' && message.content === content) {
          retriedUserIndex = index
          break
        }
      }
    }
    setMessages((current) =>
      retryMessageId
        ? current.filter((message) => message.id !== retryMessageId)
        : [
            ...current,
            {
              id: crypto.randomUUID(),
              role: 'user',
              content,
              createdAt: new Date().toISOString(),
            },
          ],
    )
    sendingRef.current = true
    setSending(true)
    try {
      const history = previousMessages
        .filter((message, index) => message.id !== 'welcome' && index !== retriedUserIndex)
        .slice(-8)
        .map(({ role, content: messageContent }) => ({ role, content: messageContent }))
      const response = await fetch('/api/ai-support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: content, history }),
      })
      const result = (await response.json()) as {
        ok?: boolean
        answer?: string
        message?: string
        fallback?: string
        links?: string[]
        support?: { kind: SupportKind; url: string } | null
      }
      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content:
          result.ok && result.answer
            ? result.answer
            : result.fallback ||
              result.message ||
              'I could not complete that request. Please try again.',
        createdAt: new Date().toISOString(),
        links: result.links,
        support: result.support,
        failedQuestion: result.ok ? undefined : content,
      }
      setMessages((current) => [...current, assistantMessage])
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: connectionErrorMessage(content),
          createdAt: new Date().toISOString(),
          failedQuestion: content,
        },
      ])
    } finally {
      sendingRef.current = false
      setSending(false)
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void send(draft)
  }

  return (
    <div className="pointer-events-none fixed right-3 bottom-[calc(86px+env(safe-area-inset-bottom))] z-[100] font-[Manrope] sm:right-6 sm:bottom-[88px]">
      {open && (
        <section
          className="pointer-events-auto flex h-[min(650px,calc(100dvh-112px-env(safe-area-inset-bottom)))] w-[calc(100vw-24px)] max-w-[390px] origin-bottom-right animate-[weber-ai-open_180ms_ease-out] flex-col overflow-hidden rounded-[22px] border border-black/10 bg-white shadow-[0_24px_80px_rgba(0,0,0,0.24)]"
          role="dialog"
          aria-modal="false"
          aria-label="Weber AI Assistant"
        >
          <header className="flex items-center gap-3 border-b border-white/10 bg-[#202124] px-4 py-3.5 text-white">
            <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-white text-[#202124]">
              <AssistantMark size={21} />
              <i className="absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-[#202124] bg-[#71d18b]" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-[14px] leading-5 font-semibold">Weber AI Assistant</h2>
                <span className="rounded-full bg-white/12 px-1.5 py-0.5 text-[8px] font-bold tracking-[0.12em]">
                  AI
                </span>
              </div>
              <p className="truncate text-[10px] text-white/65">
                Ask Me Anything About Weber Store
              </p>
            </div>
            <button
              type="button"
              onClick={clearChat}
              className="grid size-9 place-items-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              aria-label="Clear conversation"
              title="Clear conversation"
            >
              <Icon size={16}>
                <path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5" />
              </Icon>
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="grid size-9 place-items-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              aria-label="Minimize chat"
              title="Minimize"
            >
              <Icon size={16}>
                <path d="M5 12h14" />
              </Icon>
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="grid size-9 place-items-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              aria-label="Close chat"
              title="Close"
            >
              <Icon size={16}>
                <path d="m6 6 12 12M18 6 6 18" />
              </Icon>
            </button>
          </header>

          <div
            ref={listRef}
            className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-[#f4f5f6] px-4 py-4 overscroll-contain"
            aria-live="polite"
            aria-busy={sending}
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-2.5 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {message.role === 'assistant' && (
                  <span className="mt-1 grid size-7 shrink-0 place-items-center rounded-full bg-[#202124] text-white">
                    <AssistantMark size={15} />
                  </span>
                )}
                <div className="max-w-[84%]">
                  <div
                    className={`rounded-[16px] px-3.5 py-3 text-[12px] leading-[1.65] shadow-sm ${
                      message.role === 'user'
                        ? 'rounded-br-[5px] bg-[#202124] text-white'
                        : 'rounded-bl-[5px] border border-black/[0.06] bg-white text-[#272727]'
                    }`}
                  >
                    {message.id === 'welcome' && (
                      <strong className="mb-2 block text-[9px] tracking-[0.08em] text-black/45 uppercase">
                        Your Digital Shopping &amp; Support Assistant
                      </strong>
                    )}
                    <p className="whitespace-pre-wrap break-words">{message.content}</p>
                    {!!message.links?.length && (
                      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-black/[0.07] pt-2.5">
                        {message.links.map((link) => (
                          <a
                            key={link}
                            href={link}
                            className="rounded-full border border-black/10 bg-[#f5f5f5] px-2.5 py-1 text-[10px] font-semibold text-[#202124] transition hover:border-black/30 hover:bg-white"
                          >
                            {linkLabels[link] ??
                              (link.startsWith('/catalogue/')
                                ? `View ${link.split('/').at(-1)?.replaceAll('-', ' ')} plans`
                                : 'Open page')}
                          </a>
                        ))}
                      </div>
                    )}
                    {message.support && (
                      <a
                        href={message.support.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 flex min-h-10 items-center justify-center gap-2 rounded-[10px] bg-[#202124] px-3 py-2 text-center text-[10px] font-semibold text-white transition hover:bg-black"
                      >
                        <Icon size={15}>
                          <path d="M20 11.4a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.4Z" />
                          <path d="M9 9.5c.8 2 2 3.2 4.2 4l1.1-1.1c.2-.2.5-.3.8-.2l2 .7M9.3 9.7 8.6 7.8c-.1-.3 0-.6.2-.8l1-1" />
                        </Icon>
                        Contact on WhatsApp for More Information
                      </a>
                    )}
                    {message.failedQuestion && (
                      <button
                        type="button"
                        onClick={() => void send(message.failedQuestion!, message.id)}
                        disabled={sending}
                        className="mt-2 text-[10px] font-bold underline underline-offset-2 disabled:opacity-50"
                      >
                        Retry AI response
                      </button>
                    )}
                  </div>
                  {message.createdAt && (
                    <time
                      className={`mt-1 block px-1 text-[9px] text-black/40 ${
                        message.role === 'user' ? 'text-right' : ''
                      }`}
                      dateTime={message.createdAt}
                    >
                      {timeLabel(message.createdAt)}
                    </time>
                  )}
                </div>
              </div>
            ))}

            {messages.length === 1 && (
              <div className="grid grid-cols-2 gap-2 pl-9">
                {quickQuestions.map(([label, question], index) => (
                  <button
                    type="button"
                    key={label}
                    onClick={() => void send(question)}
                    className={`min-h-10 rounded-[10px] border border-black/10 bg-white px-2.5 py-2 text-left text-[10px] leading-4 font-semibold text-[#202124] shadow-sm transition hover:-translate-y-0.5 hover:border-black/30 ${
                      index === quickQuestions.length - 1 ? 'col-span-2' : ''
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {sending && (
              <div className="flex items-center gap-2.5">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#202124] text-white">
                  <AssistantMark size={15} />
                </span>
                <div
                  className="flex items-center gap-1 rounded-[16px] rounded-bl-[5px] border border-black/[0.06] bg-white px-4 py-3.5 shadow-sm"
                  aria-label="Weber AI Assistant is typing"
                >
                  {[0, 1, 2].map((dot) => (
                    <span
                      key={dot}
                      className="size-1.5 animate-bounce rounded-full bg-black/45"
                      style={{ animationDelay: `${dot * 120}ms` }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <form onSubmit={submit} className="shrink-0 border-t border-black/[0.07] bg-white p-3">
            {notice && (
              <p className="mb-2 text-[10px] font-medium text-[#8a3428]" role="status">
                {notice}
              </p>
            )}
            <div className="flex min-w-0 items-end gap-2 rounded-[14px] border border-black/15 bg-[#fafafa] p-1.5 focus-within:border-black/45 focus-within:bg-white">
              <textarea
                ref={inputRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    if (draft.trim()) void send(draft)
                  }
                }}
                rows={1}
                maxLength={1_000}
                enterKeyHint="send"
                placeholder="Ask about products, subscriptions, payments, or services..."
                className="box-border h-12 max-h-20 min-h-12 w-full min-w-0 flex-1 resize-none overflow-x-hidden overflow-y-hidden bg-transparent px-2 py-2 text-[12px] leading-4 break-words whitespace-pre-wrap text-[#202124] outline-none [overflow-wrap:anywhere] placeholder:text-black/40"
                aria-label="Message Weber AI Assistant"
                disabled={sending}
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="grid size-10 shrink-0 place-items-center rounded-[11px] bg-[#202124] text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-35"
                aria-label="Send message"
              >
                <Icon size={17}>
                  <path d="m4 4 17 8-17 8 3-8-3-8Z" />
                  <path d="M7 12h14" />
                </Icon>
              </button>
            </div>
            <p className="mt-2 text-center text-[9px] leading-4 text-black/45">
              AI can make mistakes. Don&apos;t share passwords, OTPs, or payment credentials.
            </p>
          </form>
        </section>
      )}

      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="pointer-events-auto group relative ml-auto flex size-14 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-black text-white shadow-[0_12px_34px_rgba(0,0,0,0.28)] transition hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#202124]"
          aria-label="Open Weber AI Assistant"
          aria-haspopup="dialog"
        >
          <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-[#202124]/20 [animation-duration:2.8s]" />
          <Image
            src="/weber-ai-robot.webp"
            alt=""
            width={239}
            height={326}
            unoptimized
            className="block h-[42px] max-h-[75%] w-auto max-w-[75%] object-contain animate-[weber-ai-robot-float_3.2s_ease-in-out_infinite]"
          />
          <span className="pointer-events-none absolute right-[calc(100%+10px)] hidden whitespace-nowrap rounded-full bg-[#202124] px-3 py-2 text-[10px] font-semibold opacity-0 shadow-lg transition group-hover:opacity-100 sm:block">
            Ask Weber AI
          </span>
        </button>
      )}
    </div>
  )
}
