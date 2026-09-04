import type { LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

/*
 * Icon system: lucide everywhere, sized through a fixed scale so icons stay
 * optically consistent. Components accept `LucideIcon` props and render them
 * through <Icon>, never with arbitrary size classes.
 */

export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

const sizes: Record<IconSize, string> = {
  xs: 'size-3.5',
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-6',
  xl: 'size-8',
}

interface IconProps {
  icon: LucideIcon
  size?: IconSize
  className?: string
  /** Icons are decorative by default; pass a label to expose one to AT. */
  label?: string
}

export function Icon({ icon: LucideComponent, size = 'sm', className, label }: IconProps) {
  return (
    <LucideComponent
      className={cn('shrink-0', sizes[size], className)}
      aria-hidden={label ? undefined : true}
      aria-label={label}
    />
  )
}
