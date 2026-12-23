import { Beaker, Copy, Download, Info, MoreHorizontal, Play, Rocket, Trash2 } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'

import {
  ControlPanel,
  ControlSection,
  ExplanationPanel,
  FormulaCard,
  GraphCard,
  QuizPanel,
  SimulationCard,
  type QuizQuestion,
} from '@/components/lab'
import {
  Accordion,
  Badge,
  Button,
  Card,
  Checkbox,
  Drawer,
  Dropdown,
  Icon,
  Input,
  Modal,
  RadioGroup,
  Reveal,
  Slider,
  Tabs,
  Tooltip,
} from '@/components/ui'
import { subjects } from '@/features/subjects/data/subjects'
import { toast } from '@/stores/toastStore'

const GRAVITY = 9.81

/* Real check-your-understanding questions, exactly as a simulation would pass them. */
const sampleQuiz: QuizQuestion[] = [
  {
    id: 'apex-acceleration',
    prompt: 'A ball is thrown straight up. At the very top of its flight, its acceleration is…',
    options: ['Zero', '9.8 m/s² downward', '9.8 m/s² upward', 'It depends on the ball’s mass'],
    correctIndex: 1,
    explanation:
      'Gravity never switches off. Velocity is momentarily zero at the apex, but the acceleration is still g, pointing down — which is exactly why the ball comes back.',
  },
  {
    id: 'force-doubling',
    prompt: 'Doubling the net force on an object of constant mass will…',
    options: [
      'Halve its acceleration',
      'Double its acceleration',
      'Quadruple its acceleration',
      'Leave its acceleration unchanged',
    ],
    correctIndex: 1,
    explanation: 'F = ma is linear: with m fixed, acceleration scales directly with net force.',
  },
]

function Section({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <Reveal>
      <section className="mb-14">
        <h2 className="text-title mb-1">{title}</h2>
        {description && <p className="text-caption text-ink-muted mb-5">{description}</p>}
        {!description && <div className="mb-5" />}
        {children}
      </section>
    </Reveal>
  )
}

/**
 * Living style guide: every design-system primitive and lab composite,
 * rendered with real controls and real physics. This page doubles as the
 * component documentation for anyone building a simulation.
 */
export default function DesignSystemPage() {
  const [modalOpen, setModalOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [launchSpeed, setLaunchSpeed] = useState(20)
  const [showTrail, setShowTrail] = useState(true)
  const [gridChecked, setGridChecked] = useState(false)
  const [precision, setPrecision] = useState<'low' | 'medium' | 'high'>('medium')
  const [email, setEmail] = useState('')

  const physics = subjects[0]!

  // y(t) = v₀t − ½gt² — the projectile height curve for the current slider value.
  const flightCurve = useMemo(() => {
    const flightTime = (2 * launchSpeed) / GRAVITY
    const steps = 60
    return Array.from({ length: steps + 1 }, (_, i) => {
      const t = (i / steps) * flightTime
      return { x: t, y: launchSpeed * t - 0.5 * GRAVITY * t * t }
    })
  }, [launchSpeed])

  return (
    <div className="container-page pb-8">
      <header className="mb-14 max-w-2xl">
        <Badge variant="accent" className="mb-4">
          Internal
        </Badge>
        <h1 className="text-headline mb-3">Design system</h1>
        <p className="text-body text-ink-muted">
          Every reusable piece of SciLab in one place — primitives, form controls, overlays, and the
          lab composites that simulations are assembled from. All examples are live.
        </p>
      </header>

      <Section
        title="Typography"
        description="One class per text role; size, leading, tracking, and weight are baked into the token."
      >
        <Card className="space-y-4">
          <p className="text-display">Display — hero statements</p>
          <p className="text-headline">Headline — page titles</p>
          <p className="text-title">Title — cards and panels</p>
          <p className="text-body">
            Body — standard reading text. Set at 15px with relaxed leading for long-form
            explanations that sit next to simulations.
          </p>
          <p className="text-caption text-ink-muted">
            Caption — secondary information, hints, and metadata.
          </p>
          <p className="overline-label">Overline — section labels</p>
        </Card>
      </Section>

      <Section title="Color" description="Semantic tokens that flip automatically between themes.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(
            [
              ['bg-surface border-line border', 'surface'],
              ['bg-surface-raised border-line border', 'surface-raised'],
              ['bg-ink', 'ink'],
              ['bg-ink-muted', 'ink-muted'],
              ['bg-accent', 'accent'],
              ['bg-success', 'success'],
              ['bg-warning', 'warning'],
              ['bg-danger', 'danger'],
            ] as const
          ).map(([swatch, name]) => (
            <Card key={name} padding="sm" variant="outline" className="flex items-center gap-3">
              <span className={`rounded-field size-9 shrink-0 ${swatch}`} aria-hidden />
              <code className="text-caption text-ink-muted">{name}</code>
            </Card>
          ))}
        </div>
      </Section>

      <Section title="Buttons">
        <Card className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button icon={Play}>With icon</Button>
          <Button loading>Loading</Button>
          <Button variant="secondary" size="icon" aria-label="More options">
            <Icon icon={MoreHorizontal} />
          </Button>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
        </Card>
      </Section>

      <Section title="Badges">
        <Card className="flex flex-wrap items-center gap-3">
          <Badge>Neutral</Badge>
          <Badge variant="accent">Accent</Badge>
          <Badge variant="success" dot>
            Running
          </Badge>
          <Badge variant="warning">Coming soon</Badge>
          <Badge variant="danger">Deprecated</Badge>
          <Badge variant="outline">Outline</Badge>
        </Card>
      </Section>

      <Section
        title="Form controls"
        description="Input, Checkbox, RadioGroup, and the Slider used by every simulation."
      >
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="space-y-5">
            <Input
              label="Email"
              type="email"
              placeholder="curie@scilab.app"
              icon={Info}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              hint="Used for classroom invites only."
            />
            <Input
              label="With an error"
              defaultValue="not-an-email"
              error="Enter a valid email address."
            />
            <Checkbox
              checked={gridChecked}
              onChange={setGridChecked}
              label="Show grid lines"
              description="Overlay a measurement grid on the stage."
            />
            <RadioGroup
              label="Simulation precision"
              value={precision}
              onChange={setPrecision}
              options={[
                { value: 'low', label: 'Low', description: 'Fastest, coarser physics steps' },
                { value: 'medium', label: 'Medium', description: 'Balanced accuracy and speed' },
                { value: 'high', label: 'High', description: 'Research-grade, heavier on CPU' },
              ]}
            />
          </Card>

          <ControlPanel
            title="Projectile controls"
            onReset={() => {
              setLaunchSpeed(20)
              setShowTrail(true)
            }}
          >
            <ControlSection label="Launch">
              <Slider
                label="Initial speed"
                value={launchSpeed}
                onChange={setLaunchSpeed}
                min={5}
                max={50}
                unit="m/s"
              />
            </ControlSection>
            <ControlSection label="Display">
              <Checkbox checked={showTrail} onChange={setShowTrail} label="Show trajectory trail" />
            </ControlSection>
          </ControlPanel>
        </div>
      </Section>

      <Section
        title="Graph card"
        description="Live plot fed by the slider above — height of a ball thrown straight up at the chosen speed."
      >
        <GraphCard
          title="Height vs. time"
          description={`Thrown upward at ${launchSpeed} m/s`}
          xLabel="time (s)"
          yLabel="height (m)"
          series={showTrail ? [{ id: 'height', label: 'Height', points: flightCurve }] : []}
        />
      </Section>

      <Section title="Tabs">
        <Tabs
          items={[
            {
              id: 'theory',
              label: 'Theory',
              content: (
                <Card>
                  <p className="text-caption text-ink-muted">
                    Under constant acceleration, position is quadratic in time — which is why the
                    height curve above is a parabola.
                  </p>
                </Card>
              ),
            },
            {
              id: 'experiment',
              label: 'Experiment',
              content: (
                <Card>
                  <p className="text-caption text-ink-muted">
                    Change the launch speed and watch the flight time scale linearly while peak
                    height scales with the square of the speed.
                  </p>
                </Card>
              ),
            },
          ]}
        />
      </Section>

      <Section title="Accordion">
        <Accordion
          defaultOpen={['why-parabola']}
          items={[
            {
              id: 'why-parabola',
              title: 'Why is the height curve a parabola?',
              content:
                'Height is h(t) = v₀t − ½gt². The t² term comes from integrating a constant acceleration twice, and any quadratic in t draws a parabola.',
            },
            {
              id: 'mass-independence',
              title: 'Why doesn’t the ball’s mass matter?',
              content:
                'Both the gravitational force and inertia scale with mass, so mass cancels: every object falls with the same acceleration g (ignoring air resistance).',
            },
          ]}
        />
      </Section>

      <Section title="Dropdown & Tooltip">
        <Card className="flex flex-wrap items-center gap-6">
          <Dropdown
            align="left"
            trigger={() => (
              <span className="brutal text-caption rounded-field inline-flex h-10 items-center gap-2 px-4 font-bold">
                Run actions
                <Icon icon={MoreHorizontal} />
              </span>
            )}
            items={[
              {
                id: 'copy',
                label: 'Copy share link',
                icon: Copy,
                onSelect: () => toast.success('Link copied'),
              },
              {
                id: 'export',
                label: 'Export data as CSV',
                icon: Download,
                onSelect: () => toast.info('Export started'),
              },
              {
                id: 'delete',
                label: 'Delete run',
                icon: Trash2,
                danger: true,
                onSelect: () => toast.error('Run deleted'),
              },
            ]}
          />
          <Tooltip content="Tooltips work on hover and keyboard focus" side="right">
            <span className="brutal text-caption rounded-field inline-flex h-10 items-center gap-2 px-4 font-bold">
              <Icon icon={Info} />
              Hover me
            </span>
          </Tooltip>
        </Card>
      </Section>

      <Section
        title="Overlays"
        description="Modal, Drawer, and Toast share one overlay and motion language."
      >
        <Card className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={() => setModalOpen(true)}>
            Open modal
          </Button>
          <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
            Open drawer
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast.success('Experiment saved', 'Your parameters were stored locally.')
            }
          >
            Success toast
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast.warning('High step count', 'Precision “high” may slow older devices.')
            }
          >
            Warning toast
          </Button>
        </Card>

        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Reset experiment?"
          description="This clears all parameters back to their defaults."
          footer={
            <>
              <Button variant="ghost" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  setModalOpen(false)
                  toast.info('Experiment reset')
                }}
              >
                Reset
              </Button>
            </>
          }
        >
          <p>
            Your current launch speed, display options, and precision settings will be lost. The
            simulation itself keeps running.
          </p>
        </Modal>

        <Drawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          title="Experiment notes"
          side="right"
        >
          <p className="text-caption text-ink-muted leading-relaxed">
            Drawers hold secondary content next to a running simulation — notes, data tables, or
            extended readings — without navigating away from the stage.
          </p>
        </Drawer>
      </Section>

      <Section
        title="Lab composites"
        description="The domain layer: what simulation pages are assembled from."
      >
        <div className="grid gap-5 lg:grid-cols-2">
          <FormulaCard
            name="Newton's Second Law"
            formula={<span>F = m·a</span>}
            description="The net force on an object equals its mass times its acceleration — the backbone of every mechanics simulation in SciLab."
            variables={[
              { symbol: 'F', name: 'Net force', unit: 'N' },
              { symbol: 'm', name: 'Mass', unit: 'kg' },
              { symbol: 'a', name: 'Acceleration', unit: 'm/s²' },
            ]}
          />

          <div className="flex flex-col gap-5">
            <SimulationCard
              title="Projectile Motion"
              summary="Launch, tune, and trace projectiles while the equations update live."
              subject={physics}
            />
            <ExplanationPanel>
              <p>
                <strong>Explanation panels</strong> sit beside a running simulation and connect what
                the student sees to the concept behind it, in plain language.
              </p>
              <p>
                They accept arbitrary content — paragraphs, lists, or inline formulas — and handle
                the prose rhythm themselves.
              </p>
            </ExplanationPanel>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <QuizPanel questions={sampleQuiz} />
          <Card className="flex flex-col items-center justify-center gap-3 text-center">
            <Icon icon={Rocket} size="xl" className="text-accent" />
            <p className="text-body font-medium">Build a simulation with these pieces</p>
            <p className="text-caption text-ink-muted max-w-xs">
              Stage in a SimulationLayout, parameters in a ControlPanel, output in a GraphCard,
              context in an ExplanationPanel, and a QuizPanel to close the loop.
            </p>
            <Badge variant="accent" className="mt-1">
              <Icon icon={Beaker} size="xs" />
              Ready for experiments
            </Badge>
          </Card>
        </div>
      </Section>
    </div>
  )
}
