import { Star } from 'lucide-react'

import { cn } from '@/lib/utils'

/** Three stars, `count` of them filled. The universal "how well did I do" of games. */
export function Stars({
  count,
  size = 'md',
  className,
}: {
  count: number
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const px = { sm: 'size-4', md: 'size-6', lg: 'size-10' }[size]
  return (
    <span
      className={cn('inline-flex items-center gap-0.5', className)}
      role="img"
      aria-label={`${count} of 3 stars`}
    >
      {[0, 1, 2].map((i) => (
        <Star
          key={i}
          className={cn(
            px,
            'stroke-current',
            i < count ? 'fill-[#ffd23f]' : 'fill-transparent opacity-40',
          )}
          strokeWidth={2.25}
          aria-hidden
        />
      ))}
    </span>
  )
}
