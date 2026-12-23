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
        className="text-ink-faint group-focus-within:text-accent pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 transition-colors"
        aria-hidden
      />
      <input
        type="search"
        role="searchbox"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="brutal placeholder:text-ink-faint rounded-field text-body focus:shadow-brutal-lg h-14 w-full pr-11 pl-11 font-medium transition-shadow outline-none [&::-webkit-search-cancel-button]:hidden"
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
