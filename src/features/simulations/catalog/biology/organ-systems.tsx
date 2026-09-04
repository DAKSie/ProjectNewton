import { createSvgRenderer, type SvgContext } from '@/features/simulations/engine/svg'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Organ Systems — switch between the body's major systems, each drawn as a
 * clear schematic with animated flow: blood looping through the circulatory
 * system, air into the lungs, food down the gut, and signals along nerves.
 */

interface SystemsState {
  alive: boolean
}

type SystemsParams = {
  system: string
  flow: boolean
}

interface Flow {
  dots: SVGCircleElement[]
  /** Position for dot i at time t, in view coordinates. */
  at: (t: number, i: number) => [number, number]
}

/** Linear position a fraction s∈[0,1] along a polyline of points. */
function samplePolyline(points: Array<[number, number]>, s: number): [number, number] {
  const clamped = ((s % 1) + 1) % 1
  const scaled = clamped * (points.length - 1)
  const i = Math.floor(scaled)
  const f = scaled - i
  const a = points[i]!
  const b = points[Math.min(i + 1, points.length - 1)]!
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
}

function makeDots(ctx: SvgContext, count: number, color: string, r = 1.8): SVGCircleElement[] {
  return Array.from({ length: count }, () =>
    ctx.el('circle', { cx: -10, cy: -10, r, style: `fill:${color}` }),
  )
}

/* ---- Each system builds its own schematic + flow ------------------------- */

function buildCirculatory(ctx: SvgContext): Flow {
  ctx.setParts([
    {
      id: 'heart',
      label: 'Heart',
      description:
        'The pump. Its left side sends oxygen-rich blood to the body; the right side sends oxygen-poor blood to the lungs.',
    },
    {
      id: 'lungs',
      label: 'Lungs',
      description:
        'Pulmonary circulation: blood drops off CO₂ and picks up O₂ here, turning from blue to red.',
    },
    {
      id: 'arteries',
      label: 'Arteries',
      description:
        'Thick, muscular vessels that carry blood away from the heart under high pressure.',
    },
    {
      id: 'veins',
      label: 'Veins',
      description: 'Carry blood back to the heart at low pressure; valves stop backflow.',
    },
    {
      id: 'body',
      label: 'Body tissues',
      description:
        'Capillaries here release O₂ to cells and collect CO₂ — blood turns from red back to blue.',
    },
  ])
  // Pulmonary loop (to lungs) and systemic loop (to body).
  ctx.el('ellipse', {
    'data-part': 'veins',
    cx: 36,
    cy: 52,
    rx: 15,
    ry: 26,
    style: 'fill:none;stroke:#4f74c4;stroke-width:3',
  })
  ctx.el('ellipse', {
    'data-part': 'arteries',
    cx: 64,
    cy: 96,
    rx: 17,
    ry: 46,
    style: 'fill:none;stroke:#c94141;stroke-width:3',
  })
  ctx.el('g', { 'data-part': 'lungs' })
  ctx.el('path', {
    'data-part': 'lungs',
    d: 'M22 30 q-8 4 -6 16 q2 8 8 5 Z',
    style: 'fill:#e59aa6',
  })
  ctx.el('path', {
    'data-part': 'lungs',
    d: 'M50 30 q8 4 6 16 q-2 8 -8 5 Z',
    style: 'fill:#e59aa6',
  })
  ctx.el('path', {
    'data-part': 'body',
    d: 'M74 128 q10 4 8 16 q-2 8 -10 4 Z',
    style: 'fill:var(--accent-soft);stroke:var(--line)',
  })
  const heart = ctx.el('g', { 'data-part': 'heart' })
  ctx.el(
    'path',
    {
      d: 'M50 66 C 45 58, 35 61, 37 71 C 39 82, 50 88, 50 88 C 50 88, 61 82, 63 71 C 65 61, 55 58, 50 66 Z',
      style: 'fill:#d64550',
    },
    heart,
  )
  ctx.data.heart = heart

  const dots = makeDots(ctx, 24, '#c94141')
  dots.forEach((d, i) => d.setAttribute('style', `fill:${i % 2 ? '#4f74c4' : '#c94141'}`))
  return {
    dots,
    at: (t, i) => {
      const onPulmonary = i % 2 === 0
      const phase = t * 0.5 + i / 12
      const a = phase * Math.PI * 2
      return onPulmonary
        ? [36 + Math.cos(a) * 15, 52 + Math.sin(a) * 26]
        : [64 + Math.cos(a) * 17, 96 + Math.sin(a) * 46]
    },
  }
}

function buildRespiratory(ctx: SvgContext): Flow {
  ctx.setParts([
    {
      id: 'airway',
      label: 'Trachea & bronchi',
      description: 'The airway branches from the windpipe into two bronchi, one for each lung.',
    },
    {
      id: 'lungs',
      label: 'Lungs',
      description: 'Spongy organs filled with millions of tiny air sacs (alveoli).',
    },
    {
      id: 'alveoli',
      label: 'Alveoli',
      description: 'Microscopic air sacs where O₂ and CO₂ diffuse between air and blood.',
    },
    {
      id: 'diaphragm',
      label: 'Diaphragm',
      description: 'A dome of muscle that flattens to pull air in and relaxes to push it out.',
    },
  ])
  ctx.el('path', {
    'data-part': 'lungs',
    d: 'M46 44 q-26 4 -22 46 q2 16 20 12 q8 -2 8 -14 V44 Z',
    style: 'fill:#e59aa6',
  })
  ctx.el('path', {
    'data-part': 'lungs',
    d: 'M54 44 q26 4 22 46 q-2 16 -20 12 q-8 -2 -8 -14 V44 Z',
    style: 'fill:#e59aa6',
  })
  ctx.el('rect', {
    'data-part': 'airway',
    x: 48,
    y: 8,
    width: 4,
    height: 36,
    rx: 2,
    style: 'fill:#c0c7d0',
  })
  ctx.el('path', {
    'data-part': 'airway',
    d: 'M50 40 L 36 54 M50 40 L 64 54',
    style: 'fill:none;stroke:#c0c7d0;stroke-width:3;stroke-linecap:round',
  })
  const alveoli: Array<[number, number]> = [
    [34, 88],
    [40, 96],
    [66, 88],
    [60, 96],
    [50, 100],
  ]
  for (const [ax, ay] of alveoli) {
    ctx.el('circle', { 'data-part': 'alveoli', cx: ax, cy: ay, r: 3.5, style: 'fill:#f2b8c0' })
  }
  ctx.el('path', {
    'data-part': 'diaphragm',
    d: 'M22 112 q28 12 56 0',
    style: 'fill:none;stroke:#b5651d;stroke-width:4;stroke-linecap:round',
  })

  const path: Array<[number, number]> = [
    [50, 6],
    [50, 40],
    [36, 54],
    [34, 80],
  ]
  const dots = makeDots(ctx, 12, '#5bb8ff')
  return {
    dots,
    at: (t, i) => samplePolyline(path, t * 0.25 + i / 12),
  }
}

function buildDigestive(ctx: SvgContext): Flow {
  ctx.setParts([
    {
      id: 'mouth',
      label: 'Mouth',
      description: 'Chewing and saliva begin mechanical and chemical digestion (starch → sugars).',
    },
    {
      id: 'esophagus',
      label: 'Oesophagus',
      description: 'A muscular tube that squeezes food to the stomach by peristalsis.',
    },
    {
      id: 'stomach',
      label: 'Stomach',
      description: 'Acid and enzymes churn food into a paste and start protein digestion.',
    },
    {
      id: 'liver',
      label: 'Liver',
      description: 'Produces bile, which emulsifies fats to speed their digestion.',
    },
    {
      id: 'small-intestine',
      label: 'Small intestine',
      description: 'Enzymes finish digestion and nutrients are absorbed into the blood.',
    },
    {
      id: 'large-intestine',
      label: 'Large intestine',
      description: 'Reabsorbs water; remaining waste is compacted into faeces.',
    },
  ])
  ctx.el('circle', { 'data-part': 'mouth', cx: 50, cy: 12, r: 7, style: 'fill:#e08a8a' })
  ctx.el('rect', {
    'data-part': 'esophagus',
    x: 47,
    y: 18,
    width: 6,
    height: 28,
    rx: 3,
    style: 'fill:#d99',
  })
  ctx.el('path', {
    'data-part': 'liver',
    d: 'M28 48 q16 -6 26 -2 q0 8 -8 10 q-12 3 -20 -2 q-2 -4 2 -6 Z',
    style: 'fill:#8a4b2b',
  })
  ctx.el('path', {
    'data-part': 'stomach',
    d: 'M52 46 q16 0 14 16 q-2 12 -16 9 q-10 -3 -5 -14 q3 -8 7 -11 Z',
    style: 'fill:#e0a458',
  })
  ctx.el('path', {
    'data-part': 'large-intestine',
    d: 'M30 78 v26 q0 10 10 10 h20 q10 0 10 -10 v-26',
    style: 'fill:none;stroke:#c98a3a;stroke-width:6;stroke-linecap:round',
  })
  ctx.el('path', {
    'data-part': 'small-intestine',
    d: 'M42 86 q10 -5 10 5 q0 10 -10 5 q-10 -5 0 -10 q10 -5 10 5 q0 10 -10 5 q-6 -3 -4 -8',
    style: 'fill:none;stroke:#e6b566;stroke-width:3.5;stroke-linecap:round',
  })

  const path: Array<[number, number]> = [
    [50, 8],
    [50, 44],
    [58, 58],
    [46, 88],
    [52, 96],
    [42, 90],
    [36, 104],
    [64, 104],
  ]
  const dots = makeDots(ctx, 10, '#8bc34a')
  return {
    dots,
    at: (t, i) => samplePolyline(path, t * 0.12 + i / 10),
  }
}

function buildNervous(ctx: SvgContext): Flow {
  ctx.setParts([
    {
      id: 'brain',
      label: 'Brain',
      description:
        'Integrates information and coordinates responses — the CPU of the nervous system.',
    },
    {
      id: 'cord',
      label: 'Spinal cord',
      description:
        'The main cable of nerves relaying signals between brain and body, and handling reflexes.',
    },
    {
      id: 'nerves',
      label: 'Peripheral nerves',
      description:
        'Branching fibres that carry electrical impulses to and from every part of the body.',
    },
  ])
  ctx.el('path', {
    'data-part': 'brain',
    d: 'M40 18 q-6 -14 10 -14 q16 0 10 14 q6 2 0 8 q-10 6 -20 0 q-6 -6 0 -8 Z',
    style: 'fill:#f2a6c0',
  })
  ctx.el('rect', {
    'data-part': 'cord',
    x: 47.5,
    y: 24,
    width: 5,
    height: 84,
    rx: 2.5,
    style: 'fill:#f0c419',
  })
  const nervePairs = [40, 56, 72, 88]
  for (const y of nervePairs) {
    ctx.el('path', {
      'data-part': 'nerves',
      d: `M48 ${y} q-22 4 -30 18`,
      style: 'fill:none;stroke:#e6b800;stroke-width:1.6',
    })
    ctx.el('path', {
      'data-part': 'nerves',
      d: `M52 ${y} q22 4 30 18`,
      style: 'fill:none;stroke:#e6b800;stroke-width:1.6',
    })
  }

  const dots = makeDots(ctx, 8, '#ffd94a', 2.2)
  return {
    dots,
    at: (t, i) => {
      // Impulses race down the cord and out along the nerves.
      const s = (t * 0.8 + i / 8) % 1
      if (s < 0.5) return [50, 24 + (s / 0.5) * 84]
      const branch = i % nervePairs.length
      const y = nervePairs[branch]!
      const f = (s - 0.5) / 0.5
      const side = i % 2 ? 1 : -1
      return [50 + side * f * 30, y + f * 18]
    },
  }
}

function buildSkeletal(ctx: SvgContext): Flow {
  ctx.setParts([
    {
      id: 'skull',
      label: 'Skull',
      description: 'Protects the brain and forms the face; fused bones with movable jaw.',
    },
    {
      id: 'spine',
      label: 'Spine (vertebral column)',
      description: 'A stack of vertebrae that supports the body and shields the spinal cord.',
    },
    {
      id: 'ribs',
      label: 'Rib cage',
      description: 'Curved bones that protect the heart and lungs and assist breathing.',
    },
    {
      id: 'pelvis',
      label: 'Pelvis',
      description: 'Anchors the legs and supports the organs of the lower abdomen.',
    },
    {
      id: 'limbs',
      label: 'Limb bones',
      description:
        'Long bones like the femur act as levers for movement and make blood cells in their marrow.',
    },
  ])
  const bone = 'fill:#eceff1;stroke:#b0bec5;stroke-width:1'
  ctx.el('circle', { 'data-part': 'skull', cx: 50, cy: 16, r: 11, style: bone })
  ctx.el('rect', { 'data-part': 'skull', x: 45, y: 24, width: 10, height: 6, style: bone })
  ctx.el('rect', { 'data-part': 'spine', x: 47, y: 30, width: 6, height: 66, rx: 3, style: bone })
  for (let i = 0; i < 5; i++) {
    const y = 38 + i * 8
    ctx.el('path', {
      'data-part': 'ribs',
      d: `M48 ${y} q-20 4 -16 18`,
      style: 'fill:none;stroke:#cfd8dc;stroke-width:3;stroke-linecap:round',
    })
    ctx.el('path', {
      'data-part': 'ribs',
      d: `M52 ${y} q20 4 16 18`,
      style: 'fill:none;stroke:#cfd8dc;stroke-width:3;stroke-linecap:round',
    })
  }
  ctx.el('path', {
    'data-part': 'pelvis',
    d: 'M38 96 q12 8 24 0 q2 10 -6 14 h-12 q-8 -4 -6 -14 Z',
    style: bone,
  })
  ctx.el('rect', { 'data-part': 'limbs', x: 40, y: 110, width: 6, height: 46, rx: 3, style: bone })
  ctx.el('rect', { 'data-part': 'limbs', x: 54, y: 110, width: 6, height: 46, rx: 3, style: bone })
  ctx.el('rect', { 'data-part': 'limbs', x: 20, y: 36, width: 6, height: 42, rx: 3, style: bone })
  ctx.el('rect', { 'data-part': 'limbs', x: 74, y: 36, width: 6, height: 42, rx: 3, style: bone })
  return { dots: [], at: () => [-10, -10] }
}

const BUILDERS: Record<string, (ctx: SvgContext) => Flow> = {
  circulatory: buildCirculatory,
  respiratory: buildRespiratory,
  digestive: buildDigestive,
  nervous: buildNervous,
  skeletal: buildSkeletal,
}

export default defineSimulation<SystemsState, SystemsParams>({
  id: 'organ-systems',
  subjectId: 'biology',
  title: 'Organ Systems',
  summary:
    'Switch between the circulatory, respiratory, digestive, nervous, and skeletal systems and watch each one flow.',
  description:
    'Five body systems, one diagram each. Watch blood loop, air rush in, food travel the gut, and nerve signals fire — hover any structure to learn its role.',
  difficulty: 'beginner',

  parameters: [
    {
      kind: 'select',
      id: 'system',
      label: 'Body system',
      defaultValue: 'circulatory',
      options: [
        { value: 'circulatory', label: 'Circulatory', description: 'Heart, blood, vessels' },
        { value: 'respiratory', label: 'Respiratory', description: 'Lungs and airways' },
        { value: 'digestive', label: 'Digestive', description: 'Mouth to intestines' },
        { value: 'nervous', label: 'Nervous', description: 'Brain, cord, nerves' },
        { value: 'skeletal', label: 'Skeletal', description: 'Bones and support' },
      ],
    },
    { kind: 'toggle', id: 'flow', label: 'Animate flow', defaultValue: true },
  ],
  resetOnParamChange: false,

  init: () => ({ alive: true }),
  step: (state) => state,

  createRenderer: createSvgRenderer<SystemsState, SystemsParams>({
    viewBox: [0, 0, 100, 165],
    key: (params) => params.system,
    hint: 'Scroll zoom · drag pan · hover structures',

    build(ctx, params) {
      const builder = BUILDERS[params.system] ?? buildCirculatory
      ctx.data.flow = builder(ctx)
    },

    update(ctx, _state, params, time) {
      const flow = ctx.data.flow as Flow | undefined
      if (!flow) return
      const t = params.flow ? time : 0
      flow.dots.forEach((dot, i) => {
        const [x, y] = flow.at(t, i)
        dot.setAttribute('cx', x.toFixed(2))
        dot.setAttribute('cy', y.toFixed(2))
      })
      // Beat the circulatory heart if present.
      const heart = ctx.data.heart as SVGGElement | undefined
      if (heart) {
        const beat = params.flow ? 1 + Math.max(0, Math.sin(time * 4)) * 0.1 : 1
        heart.style.transformBox = 'fill-box'
        heart.style.transformOrigin = 'center'
        heart.style.transform = `scale(${beat.toFixed(3)})`
      }
    },
  }),

  formula: {
    name: 'Levels of organisation',
    formula: <span>cells → tissues → organs → systems</span>,
    description:
      'Similar cells form tissues, tissues form organs, and organs that share a job form an organ system. Systems working together make the whole organism.',
  },

  explanation: (
    <>
      <p>
        No organ works alone. An <strong>organ system</strong> is a team of organs with a shared
        purpose — and the systems depend on each other in turn.
      </p>
      <p>
        The <strong>respiratory</strong> system loads oxygen into blood that the{' '}
        <strong>circulatory</strong> system then delivers everywhere; the <strong>digestive</strong>{' '}
        system supplies the fuel; the <strong>nervous</strong> system coordinates the timing; and
        the <strong>skeletal</strong> system provides the frame it all hangs on.
      </p>
      <p>Switch systems with the selector and follow the moving particles to trace each pathway.</p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Interdependence task:</strong> pick any two systems and have students explain how
        one fails if the other stops (e.g. circulatory without respiratory).
      </p>
      <p>
        <strong>Flow directions:</strong> in the circulatory view, note the two separate loops —
        pulmonary (heart↔lungs) and systemic (heart↔body). This double circulation is a key exam
        point.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'double-circulation',
      prompt: 'Why is the human circulatory system called a "double" circulation?',
      options: [
        'Blood passes through the heart twice per full loop — once for the lungs, once for the body',
        'There are two hearts',
        'Blood is pumped twice as fast as needed',
        'It has two types of blood cells',
      ],
      correctIndex: 0,
      explanation:
        'One loop carries blood to the lungs and back; the other to the body and back. Blood therefore passes through the heart twice each complete circuit.',
    },
    {
      id: 'organisation',
      prompt: 'Put the levels of organisation in order, smallest first.',
      options: [
        'Organ → tissue → cell → system',
        'Cell → tissue → organ → system',
        'System → organ → tissue → cell',
        'Tissue → cell → system → organ',
      ],
      correctIndex: 1,
      explanation:
        'Cells build tissues, tissues build organs, and cooperating organs form systems.',
    },
    {
      id: 'nervous-role',
      prompt: 'The main job of the nervous system is to…',
      options: [
        'Digest food',
        'Pump blood',
        'Detect stimuli and coordinate rapid responses',
        'Support the body',
      ],
      correctIndex: 2,
      explanation:
        'The nervous system senses changes and sends fast electrical impulses to coordinate the body’s response.',
    },
  ],
})
