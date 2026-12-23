import { Link } from 'react-router-dom'

/**
 * Text-only footer for grown-ups. Children's-UX research (NN/g) recommends
 * keeping parent/teacher material out of kids' paths, e.g. in a plain footer.
 */
export function Footer() {
  return (
    <footer className="border-line bg-surface-raised mt-12 border-t-[3px]">
      <div className="container-page text-caption text-ink-muted flex flex-col gap-2 py-6">
        <p>
          <strong className="text-ink">For grown-ups:</strong> every level runs on real equations
          and data (PubChem, NASA, NCBI, RCSB PDB). Turn on <em>Teacher mode</em> in a level’s Learn
          tab for answer keys and notes. Stars are saved on this device only. Keyboard:{' '}
          <kbd className="kbd">Space</kbd> play/pause, <kbd className="kbd">R</kbd> start over.
        </p>
        <p>
          Art: Fluent Emoji © Microsoft (MIT) and Health Icons (CC0, public domain) — see
          src/assets/art/LICENSE.md.
        </p>
        <p className="flex flex-wrap gap-x-4">
          <span>© {new Date().getFullYear()} SciLab</span>
          <Link to="/design-system" className="hover:text-ink underline underline-offset-4">
            Design system
          </Link>
        </p>
      </div>
    </footer>
  )
}
