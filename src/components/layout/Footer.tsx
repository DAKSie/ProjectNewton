import { Link } from 'react-router-dom'

import { Logo } from '@/components/ui'
import { subjects } from '@/features/subjects/data/subjects'

export function Footer() {
  return (
    <footer className="border-line/60 mt-24 border-t">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo />
          <p className="text-ink-muted max-w-xs text-sm leading-relaxed">
            A virtual science laboratory for curious minds. Experiment freely — no goggles required.
          </p>
        </div>

        <div>
          <h3 className="overline-label mb-4">Subjects</h3>
          <ul className="space-y-2.5">
            {subjects.map((subject) => (
              <li key={subject.id}>
                <Link
                  to={`/subjects/${subject.id}`}
                  className="text-ink-muted hover:text-ink text-sm transition-colors"
                >
                  {subject.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="overline-label mb-4">Explore</h3>
          <ul className="space-y-2.5">
            <li>
              <Link to="/" className="text-ink-muted hover:text-ink text-sm transition-colors">
                Home
              </Link>
            </li>
            <li>
              <Link
                to="/subjects"
                className="text-ink-muted hover:text-ink text-sm transition-colors"
              >
                All subjects
              </Link>
            </li>
            <li>
              <Link
                to="/design-system"
                className="text-ink-muted hover:text-ink text-sm transition-colors"
              >
                Design system
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="overline-label mb-4">Project</h3>
          <p className="text-ink-muted text-sm leading-relaxed">
            Built as part of Project Newton. Open for students, teachers, and the endlessly curious.
          </p>
        </div>
      </div>

      <div className="border-line/60 border-t">
        <div className="text-ink-faint container-page flex items-center justify-between py-6 text-xs">
          <span>© {new Date().getFullYear()} SciLab Interactive</span>
          <span>Made for science class, minus the cleanup</span>
        </div>
      </div>
    </footer>
  )
}
