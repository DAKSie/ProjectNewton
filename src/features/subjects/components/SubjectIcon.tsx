import type { Subject } from '@/features/subjects/types'
import { cn } from '@/lib/utils'

const sizes = {
  sm: 'size-7 [&_svg]:size-3.5 border-2',
  md: 'size-10 [&_svg]:size-5 border-2',
  lg: 'size-14 [&_svg]:size-7 border-[3px]',
}

/** The subject's identity block: flat color, ink border, black icon. */
export function SubjectIcon({
  subject,
  size = 'md',
  className,
}: {
  subject: Subject
  size?: keyof typeof sizes
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'border-line text-on-color rounded-field flex shrink-0 items-center justify-center',
        sizes[size],
        size !== 'sm' && 'shadow-brutal-sm',
        subject.color,
        className,
      )}
    >
      <subject.icon strokeWidth={2.25} />
    </span>
  )
}
