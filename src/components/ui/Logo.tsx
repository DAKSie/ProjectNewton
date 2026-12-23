import { FlaskConical } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Logo() {
  return (
    <Link
      to="/"
      className="group focus-ring rounded-field flex items-center gap-2.5"
      aria-label="SciLab Interactive home"
    >
      <span className="border-line bg-highlight text-on-color rounded-field shadow-brutal-sm flex size-9 items-center justify-center border-2 transition-transform duration-150 group-hover:-rotate-6">
        <FlaskConical className="size-5" strokeWidth={2.5} />
      </span>
      <span className="text-lg leading-none font-bold tracking-tight">
        SciLab<span className="text-accent">.</span>
      </span>
    </Link>
  )
}
