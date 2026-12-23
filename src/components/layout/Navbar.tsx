import { AnimatePresence, motion } from 'framer-motion'
import { Menu, Star, X } from 'lucide-react'
import { useState } from 'react'
import { NavLink } from 'react-router-dom'

import { Logo, ThemeToggle } from '@/components/ui'
import { simulations } from '@/features/simulations/registry'
import { SubjectIcon } from '@/features/subjects/components/SubjectIcon'
import { subjects } from '@/features/subjects/data/subjects'
import { cn } from '@/lib/utils'
import { starsFor, useProgressStore } from '@/stores/progressStore'

const links = [
  { to: '/', label: 'Home' },
  { to: '/subjects', label: 'Worlds' },
]

/** Total stars won — always visible, the game's score. */
function StarChip() {
  const missions = useProgressStore((s) => s.missions)
  const stars = simulations.reduce((sum, s) => sum + starsFor(missions, s.id), 0)
  return (
    <NavLink
      to="/subjects"
      className="focus-ring border-line bg-surface-raised rounded-field font-display inline-flex h-11 items-center gap-1.5 border-2 px-3 text-lg font-semibold"
      aria-label={`${stars} stars collected`}
    >
      <Star className="size-5 fill-[#ffd23f]" strokeWidth={2.5} aria-hidden />
      <span className="tabular-nums">{stars}</span>
    </NavLink>
  )
}

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'focus-ring rounded-field font-display flex h-12 items-center border-2 px-4 text-lg font-semibold transition-colors',
      isActive
        ? 'border-line bg-highlight text-on-color shadow-brutal-sm'
        : 'text-ink border-transparent hover:border-line hover:bg-accent-soft',
    )

  return (
    <header className="bg-surface border-line fixed inset-x-0 top-0 z-50 border-b-[3px]">
      <nav className="container-wide flex h-16 items-center justify-between gap-3">
        <Logo />

        <div className="hidden items-center gap-2 md:flex">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === '/'} className={navLinkClass}>
              {link.label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <StarChip />
          <div className="hidden md:block">
            <ThemeToggle />
          </div>
          <button
            type="button"
            className="focus-ring border-line bg-surface-raised rounded-field flex size-12 items-center justify-center border-2 md:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.12, ease: 'easeOut' }}
            className="border-line bg-surface-raised border-t-2 p-3 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  {link.label}
                </NavLink>
              ))}
            </div>
            <div className="border-line my-3 border-t-2 border-dashed" />
            <div className="grid grid-cols-2 gap-2">
              {subjects.map((subject) => (
                <NavLink
                  key={subject.id}
                  to={`/subjects/${subject.id}`}
                  onClick={() => setMobileOpen(false)}
                  className="focus-ring border-line rounded-field hover:bg-accent-soft font-display flex min-h-14 items-center gap-2.5 border-2 p-2 font-semibold"
                >
                  <SubjectIcon subject={subject} size="sm" />
                  {subject.name}
                </NavLink>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="font-bold">Light / dark</span>
              <ThemeToggle />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
