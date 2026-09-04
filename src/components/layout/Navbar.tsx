import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { NavLink } from 'react-router-dom'

import { Logo, ThemeToggle } from '@/components/ui'
import { subjects } from '@/features/subjects/data/subjects'
import { cn } from '@/lib/utils'

const links = [
  { to: '/', label: 'Home' },
  { to: '/subjects', label: 'Subjects' },
]

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'rounded-full px-4 py-1.5 text-sm transition-colors duration-200',
      isActive ? 'bg-accent-soft text-ink font-medium' : 'text-ink-muted hover:text-ink',
    )

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      {/* Floating glass bar, Linear/Apple style, detached from the edge */}
      <div className="mx-auto mt-3 w-[min(100%-1.5rem,72rem)]">
        <nav className="glass flex h-14 items-center justify-between rounded-2xl pr-3 pl-5 shadow-lg shadow-black/[0.03] dark:shadow-black/20">
          <Logo />

          <div className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.to === '/'} className={navLinkClass}>
                {link.label}
              </NavLink>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              className="text-ink-muted hover:text-ink flex size-9 items-center justify-center rounded-full transition-colors md:hidden"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="glass mt-2 overflow-hidden rounded-2xl p-2 shadow-xl md:hidden"
            >
              {links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'block rounded-xl px-4 py-2.5 text-sm transition-colors',
                      isActive ? 'bg-accent-soft font-medium' : 'text-ink-muted hover:text-ink',
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              <div className="border-line my-2 border-t" />
              {subjects.map((subject) => (
                <NavLink
                  key={subject.id}
                  to={`/subjects/${subject.id}`}
                  onClick={() => setMobileOpen(false)}
                  className="text-ink-muted hover:text-ink flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition-colors"
                >
                  <subject.icon className={cn('size-4', subject.iconTint)} />
                  {subject.name}
                </NavLink>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  )
}
