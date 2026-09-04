import { Search, X } from 'lucide-react'

import { cn } from '@/lib/utils'

interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  autoFocus?: boolean
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
  className,
  autoFocus = false,
}: SearchInputProps) {
  return (
    <div className={cn('group relative', className)}>
      <Search
        className="text-ink-faint group-focus-within:text-accent pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 transition-colors"
        aria-hidden
      />
      <input
        type="search"
        role="searchbox"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="glass placeholder:text-ink-faint focus:border-accent/50 focus:ring-accent/20 h-12 w-full rounded-full pr-11 pl-11 text-sm outline-none focus:ring-4 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="text-ink-faint hover:text-ink absolute top-1/2 right-4 -translate-y-1/2 transition-colors"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}
