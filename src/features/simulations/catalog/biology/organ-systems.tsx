import intestineArt from '@/assets/art/organ-intestine.svg?raw'
import liverArt from '@/assets/art/organ-liver.svg?raw'
import organLungsArt from '@/assets/art/organ-lungs.svg?raw'
import stomachArt from '@/assets/art/organ-stomach.svg?raw'
import lungsArt from '@/assets/art/lungs.svg?raw'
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
        'Carry blood AWAY from the heart under high pressure. Most carry oxygen-rich blood — but the pulmonary artery carries oxygen-poor blood to the lungs.',
    },
    {
      id: 'veins',
      label: 'Veins',
      description:
        'Carry blood BACK to the heart at low pressure; valves stop backflow. The pulmonary veins bring oxygen-rich blood home from the lungs.',
    },
    {
      id: 'body',
      label: 'Body tissues',
      description:
        'Capillaries here release O₂ to cells and collect CO₂ — blood turns from red back to blue.',
    },
  ])
  /*
   * The textbook double circulation, drawn as a figure-8. Blue = oxygen-poor,
   * red = oxygen-rich. Arteries leave the heart (the pulmonary artery is BLUE),
   * veins return to it (the pulmonary vein is RED) — color is about oxygen,
   * not vessel type. Blood changes color in the lungs and in the body.
   */
  const ink = 'stroke:#111;stroke-width:2px;vector-effect:non-scaling-stroke;stroke-linejoin:round'
  const vessel = (part: string, d: string, color: string) =>
    ctx.el('path', {
      'data-part': part,
      d,
      style: `fill:none;stroke:${color};stroke-width:4.5;stroke-linecap:round`,
    })
  const BLUE = '#4f74c4'
  const RED = '#d93a4a'

  // Lungs (top) and body tissues (bottom)
  // Lungs: real medical vector art (Health Icons, CC0), colored and outlined.
  const lungs = ctx.el('g', { 'data-part': 'lungs' })
  ctx.art(
    organLungsArt,
    {
      x: 22,
      y: 2,
      width: 56,
      height: 56,
      style:
        'color:#f29aa8;stroke:#111;stroke-width:1px;vector-effect:non-scaling-stroke;paint-order:stroke',
    },
    lungs,
  )
  ctx.el('rect', {
    'data-part': 'body',
    x: 22,
    y: 122,
    width: 56,
    height: 26,
    rx: 8,
    style: `fill:var(--accent-soft);${ink}`,
  })
  const label = (text: string, x: number, y: number) =>
    ctx.text(text, {
      x,
      y,
      'text-anchor': 'middle',
      style: 'fill:var(--ink);font:700 5px Andika,sans-serif',
    })
  label('lungs', 50, 9)
  label('body', 50, 138)

  // Vessels: pulmonary artery (blue, up), pulmonary vein (red, down),
  // aorta & arteries (red, down to body), veins (blue, back up).
  vessel('arteries', 'M44 70 C40 58 36 52 36 44', BLUE)
  vessel('veins', 'M64 44 C64 52 60 58 56 70', RED)
  vessel('arteries', 'M58 92 C66 100 70 110 70 122', RED)
  vessel('veins', 'M30 122 C30 108 36 96 42 88', BLUE)
  label('O₂ in', 50, 52)
  label('O₂ out', 50, 117)

  // Heart: right side (your left) pumps oxygen-poor blood, left side oxygen-rich.
  const heart = ctx.el('g', { 'data-part': 'heart' })
  ctx.el(
    'path',
    { d: 'M50 72 C46 64 35 66 36 76 C37 85 46 90 50 94 Z', style: `fill:${BLUE};${ink}` },
    heart,
  )
  ctx.el(
    'path',
    { d: 'M50 72 C54 64 65 66 64 76 C63 85 54 90 50 94 Z', style: `fill:${RED};${ink}` },
    heart,
  )
  ctx.data.heart = heart

  // One continuous circuit for the moving blood cells (not drawn).
  const circuit = ctx.el('path', {
    d: 'M30 122 C30 108 36 96 42 88 L44 70 C40 58 36 52 36 44 C36 24 64 24 64 44 C64 52 60 58 56 70 L58 92 C66 100 70 110 70 122 C70 142 30 142 30 122 Z',
    style: 'fill:none;stroke:none',
  })
  const length = circuit.getTotalLength()
  const dots = makeDots(ctx, 16, RED, 1.9)
  dots.forEach((d) => d.setAttribute('style', `fill:${RED};${ink}`))
  return {
    dots,
    at: (t, i) => {
      const p = circuit.getPointAtLength(((((t * 0.1 + i / 16) % 1) + 1) % 1) * length)
      // Left half of the figure carries oxygen-poor blood, right half oxygen-rich.
      dots[i]!.style.fill = p.x < 50 ? BLUE : RED
      return [p.x, p.y]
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
  // Lungs with their trachea and bronchi: Health Icons (CC0) vector art.
  ctx.art(organLungsArt, {
    'data-part': 'lungs',
    x: 18,
    y: 38,
    width: 64,
    height: 64,
    style:
      'color:#f29aa8;stroke:#111;stroke-width:1px;vector-effect:non-scaling-stroke;paint-order:stroke',
  })
  ctx.el('rect', {
    'data-part': 'airway',
    x: 48,
    y: 8,
    width: 4,
    height: 36,
    rx: 2,
    style: 'fill:#c0c7d0;stroke:#111;stroke-width:1.5px;vector-effect:non-scaling-stroke',
  })
  // Tap zone for the windpipe and bronchi drawn inside the lungs art.
  ctx.el('rect', {
    'data-part': 'airway',
    x: 46,
    y: 42,
    width: 8,
    height: 16,
    style: 'fill:transparent',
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
  // Liver and stomach: Health Icons (CC0) vector art, colored and outlined.
  ctx.art(liverArt, {
    'data-part': 'liver',
    x: 22,
    y: 38,
    width: 34,
    height: 34,
    style:
      'color:#9a4f2c;stroke:#111;stroke-width:1px;vector-effect:non-scaling-stroke;paint-order:stroke',
  })
  ctx.art(stomachArt, {
    'data-part': 'stomach',
    x: 46,
    y: 42,
    width: 28,
    height: 28,
    style:
      'color:#f0b45c;stroke:#111;stroke-width:1px;vector-effect:non-scaling-stroke;paint-order:stroke',
  })
  ctx.el('path', {
    'data-part': 'large-intestine',
    d: 'M30 78 v26 q0 10 10 10 h20 q10 0 10 -10 v-26',
    style: 'fill:none;stroke:#c98a3a;stroke-width:6;stroke-linecap:round',
  })
  ctx.art(intestineArt, {
    'data-part': 'small-intestine',
    x: 36,
    y: 76,
    width: 28,
    height: 28,
    style:
      'color:#f2c374;stroke:#111;stroke-width:1px;vector-effect:non-scaling-stroke;paint-order:stroke',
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

  missions: [
    {
      id: 'heart',
      title: 'Circulatory system: find the pump',
      hint: 'Choose “Circulatory”, then press the part that pushes blood around.',
      check: (_s, p, ctx) => p.system === 'circulatory' && ctx.selected === 'heart',
    },
    {
      id: 'ribs',
      title: 'Find the bones that guard your heart and lungs',
      hint: 'Choose “Skeletal” and look at the chest — they curve around like a cage.',
      check: (_s, p, ctx) => p.system === 'skeletal' && ctx.selected === 'ribs',
    },
    {
      id: 'cord',
      title: 'Find the body’s message highway',
      hint: 'Choose “Nervous”. It runs from the brain down the middle of your back.',
      check: (_s, p, ctx) => p.system === 'nervous' && ctx.selected === 'cord',
    },
  ],

  intro: {
    art: lungsArt,
    hook: 'See how your body’s systems work!',
    steps: [
      { target: 'param:system', text: 'Switch to another body system.', doIt: true },
      { target: 'stage', text: 'Press a part to learn its job.', doIt: true },
    ],
  },

  createRenderer: createSvgRenderer<SystemsState, SystemsParams>({
    viewBox: [0, 0, 100, 165],
    key: (params) => params.system,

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
