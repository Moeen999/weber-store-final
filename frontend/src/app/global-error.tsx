'use client'

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en">
      <body>
        <main className="min-h-screen flex flex-col items-center justify-center px-8 text-center">
          <p className="eyebrow">WEBER STORE</p>
          <h1 className="text-3xl font-semibold tracking-tight">Something went wrong.</h1>
          <p className="mt-4 text-zinc-600">Please try loading this page again.</p>
          <button className="button button-dark mt-6" onClick={reset}>
            Try again
          </button>
        </main>
      </body>
    </html>
  )
}
