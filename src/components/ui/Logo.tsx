import { FlaskConical } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Logo() {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label="SciLab Interactive home">
      <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 shadow-lg shadow-violet-500/25 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-6">
        <FlaskConical className="size-4 text-white" />
      </span>
      <span className="text-[15px] font-semibold tracking-tight">
        SciLab <span className="text-ink-muted font-normal">Interactive</span>
      </span>
    </Link>
  )
}
