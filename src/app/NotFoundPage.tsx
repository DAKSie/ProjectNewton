import { Compass } from 'lucide-react'

import { LinkButton } from '@/components/ui'

export default function NotFoundPage() {
  return (
    <div className="container-page flex flex-col items-center py-24 text-center">
      <span className="brutal rounded-card mb-6 flex size-16 items-center justify-center">
        <Compass className="text-ink-faint size-8" />
      </span>
      <p className="overline-label text-accent mb-2">404</p>
      <h1 className="text-headline mb-3">This experiment doesn’t exist</h1>
      <p className="text-ink-muted mb-8 max-w-sm text-balance">
        The page you’re looking for was moved, renamed, or never made it out of the lab.
      </p>
      <LinkButton to="/">Back to the lab</LinkButton>
    </div>
  )
}
