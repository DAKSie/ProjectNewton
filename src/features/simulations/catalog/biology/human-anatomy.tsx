import { createSvgRenderer, type SvgPart } from '@/features/simulations/engine/svg'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Human Anatomy — a front-view body with the major organs, each labelled on
 * hover. The heart pulses at the rate set by the slider and the lungs breathe,
 * so the diagram reads as a living body rather than a static poster.
 */

interface AnatomyState {
  alive: boolean
}

type AnatomyParams = {
  heartRate: number
  breathing: boolean
}

const PARTS: SvgPart[] = [
  {
    id: 'brain',
    label: 'Brain',
    description:
      'The control centre of the nervous system — processes senses, thought, and movement.',
  },
  {
    id: 'trachea',
    label: 'Trachea (windpipe)',
    description: 'Carries air between the throat and the lungs, branching into the bronchi.',
  },
  {
    id: 'lungs',
    label: 'Lungs',
    description:
      'Where gas exchange happens: oxygen enters the blood and carbon dioxide leaves it.',
  },
  {
    id: 'heart',
    label: 'Heart',
    description: 'A muscular double pump that pushes blood around the body and to the lungs.',
  },
  {
    id: 'liver',
    label: 'Liver',
    description: 'Processes nutrients, detoxifies the blood, and makes bile to digest fats.',
  },
  {
    id: 'stomach',
    label: 'Stomach',
    description:
      'A muscular bag that churns food with acid and enzymes to begin protein digestion.',
  },
  {
    id: 'kidneys',
    label: 'Kidneys',
    description: 'Filter waste and excess water from the blood to form urine.',
  },
  {
    id: 'small-intestine',
    label: 'Small intestine',
    description:
      'Most digestion and nutrient absorption happens here across its huge folded surface.',
  },
  {
    id: 'large-intestine',
    label: 'Large intestine',
    description: 'Absorbs water and salts from remaining food, forming and storing faeces.',
  },
  {
    id: 'bladder',
    label: 'Bladder',
    description: 'Stores urine from the kidneys until it is released.',
  },
]

export default defineSimulation<AnatomyState, AnatomyParams>({
  id: 'human-anatomy',
  subjectId: 'biology',
  title: 'Human Anatomy',
  summary:
    'Explore the major organs of the human body — hover to identify each one and watch the heart beat in real time.',
  description:
    'A living front-view diagram of the human organs. Hover any organ to learn what it does, set the heart rate and watch it pulse, and zoom in for detail.',
  difficulty: 'beginner',

  parameters: [
    {
      kind: 'slider',
      id: 'heartRate',
      label: 'Heart rate',
      min: 40,
      max: 180,
      step: 1,
      unit: 'bpm',
      defaultValue: 72,
    },
    { kind: 'toggle', id: 'breathing', label: 'Breathing motion', defaultValue: true },
  ],
  resetOnParamChange: false,

  init: () => ({ alive: true }),
  step: (state) => state,

  createRenderer: createSvgRenderer<AnatomyState, AnatomyParams>({
    viewBox: [0, 0, 100, 170],
    hint: 'Scroll zoom · drag pan · hover organs',

    build(ctx) {
      ctx.setParts(PARTS)

      // ---- Body silhouette (soft, theme-aware) ----
      const body = 'fill:var(--accent-soft);stroke:var(--line);stroke-width:1'
      ctx.el('circle', { cx: 50, cy: 18, r: 12, style: body }) // head
      ctx.el('rect', { x: 45, y: 28, width: 10, height: 8, style: body }) // neck
      ctx.el('rect', { x: 30, y: 34, width: 40, height: 64, rx: 16, style: body }) // torso
      ctx.el('rect', { x: 18, y: 36, width: 10, height: 52, rx: 5, style: body }) // left arm
      ctx.el('rect', { x: 72, y: 36, width: 10, height: 52, rx: 5, style: body }) // right arm
      ctx.el('rect', { x: 36, y: 94, width: 12, height: 64, rx: 6, style: body }) // left leg
      ctx.el('rect', { x: 52, y: 94, width: 12, height: 64, rx: 6, style: body }) // right leg

      // ---- Brain ----
      ctx.el('circle', { 'data-part': 'brain', cx: 50, cy: 16, r: 8.5, style: 'fill:#f2a6c0' })
      ctx.el('path', {
        'data-part': 'brain',
        d: 'M43 16 q3 -4 7 0 q3 -4 7 0 M44 19 q3 -3 6 0 q3 -3 6 0',
        style: 'fill:none;stroke:#c76a90;stroke-width:0.8',
      })

      // ---- Trachea ----
      ctx.el('rect', {
        'data-part': 'trachea',
        x: 48.5,
        y: 30,
        width: 3,
        height: 16,
        rx: 1.5,
        style: 'fill:#c0c7d0',
      })

      // ---- Lungs (group so both animate together) ----
      const lungs = ctx.el('g', { 'data-part': 'lungs' })
      ctx.el(
        'path',
        { d: 'M48 44 q-14 2 -12 22 q1 8 10 6 q4 -1 4 -8 Z', style: 'fill:#e59aa6' },
        lungs,
      )
      ctx.el(
        'path',
        { d: 'M52 44 q14 2 12 22 q-1 8 -10 6 q-4 -1 -4 -8 Z', style: 'fill:#e59aa6' },
        lungs,
      )
      ctx.data.lungs = lungs

      // ---- Heart (group, pulses) ----
      const heart = ctx.el('g', { 'data-part': 'heart' })
      ctx.el(
        'path',
        {
          d: 'M50 54 C 46 48, 39 50, 40 57 C 41 64, 50 68, 50 68 C 50 68, 59 64, 60 57 C 61 50, 54 48, 50 54 Z',
          style: 'fill:#d64550',
        },
        heart,
      )
      ctx.data.heart = heart

      // ---- Liver ----
      ctx.el('path', {
        'data-part': 'liver',
        d: 'M34 70 q16 -6 30 -2 q1 8 -6 10 q-14 4 -24 0 q-3 -5 0 -8 Z',
        style: 'fill:#8a4b2b',
      })

      // ---- Stomach ----
      ctx.el('path', {
        'data-part': 'stomach',
        d: 'M56 72 q10 0 8 10 q-2 8 -10 6 q-6 -2 -3 -9 q2 -6 5 -7 Z',
        style: 'fill:#e0a458',
      })

      // ---- Kidneys ----
      ctx.el('path', {
        'data-part': 'kidneys',
        d: 'M38 86 q-5 0 -4 6 q1 5 5 4 q3 -1 2 -6 q-1 -4 -3 -4 Z',
        style: 'fill:#7d3f22',
      })
      ctx.el('path', {
        'data-part': 'kidneys',
        d: 'M62 86 q5 0 4 6 q-1 5 -5 4 q-3 -1 -2 -6 q1 -4 3 -4 Z',
        style: 'fill:#7d3f22',
      })

      // ---- Large intestine frame ----
      ctx.el('path', {
        'data-part': 'large-intestine',
        d: 'M36 84 v18 q0 8 8 8 h12 q8 0 8 -8 v-18',
        style: 'fill:none;stroke:#c98a3a;stroke-width:5;stroke-linecap:round',
      })

      // ---- Small intestine coils ----
      ctx.el('path', {
        'data-part': 'small-intestine',
        d: 'M42 92 q8 -4 8 4 q0 8 -8 4 q-8 -4 0 -8 q8 -4 8 4 q0 8 -8 4',
        style: 'fill:none;stroke:#e6b566;stroke-width:3;stroke-linecap:round',
      })

      // ---- Bladder ----
      ctx.el('path', {
        'data-part': 'bladder',
        d: 'M50 110 q7 0 6 7 q-1 5 -6 5 q-5 0 -6 -5 q-1 -7 6 -7 Z',
        style: 'fill:#dcc23f',
      })

      // ---- Heart-rate readout ----
      ctx.data.readout = ctx.text('', {
        x: 4,
        y: 10,
        style: 'fill:var(--ink);font:600 6px Inter,sans-serif',
      })
    },

    update(ctx, _state, params, time) {
      const beatsPerSec = params.heartRate / 60
      const heart = ctx.data.heart as SVGGElement | undefined
      if (heart) {
        const beat = 1 + Math.max(0, Math.sin(time * beatsPerSec * Math.PI * 2)) * 0.12
        heart.style.transformBox = 'fill-box'
        heart.style.transformOrigin = 'center'
        heart.style.transform = `scale(${beat.toFixed(3)})`
      }
      const lungs = ctx.data.lungs as SVGGElement | undefined
      if (lungs) {
        // ~15 breaths per minute when enabled.
        const breath = params.breathing ? 1 + Math.sin(time * 1.6) * 0.05 : 1
        lungs.style.transformBox = 'fill-box'
        lungs.style.transformOrigin = 'center'
        lungs.style.transform = `scale(${breath.toFixed(3)})`
      }
      const readout = ctx.data.readout as SVGTextElement | undefined
      if (readout) readout.textContent = `${params.heartRate} bpm`
    },
  }),

  formula: {
    name: 'Cardiac output',
    formula: <span>CO = HR × SV</span>,
    description:
      'The blood your heart pumps per minute equals heart rate times stroke volume (the blood ejected per beat). Raising the slider raises cardiac output — exactly what happens during exercise.',
    variables: [
      { symbol: 'CO', name: 'Cardiac output', unit: 'mL/min' },
      { symbol: 'HR', name: 'Heart rate', unit: 'beats/min' },
      { symbol: 'SV', name: 'Stroke volume', unit: 'mL/beat' },
    ],
  },

  explanation: (
    <>
      <p>
        The body's organs are grouped into cooperating systems. The <strong>heart and lungs</strong>{' '}
        work as a team: the lungs load blood with oxygen, and the heart pumps that blood to every
        cell and back.
      </p>
      <p>
        Below the diaphragm sits the digestive tract —{' '}
        <strong>stomach, liver, and intestines</strong> — which extracts energy and nutrients from
        food, while the <strong>kidneys and bladder</strong> clean the blood and remove waste.
      </p>
      <p>
        Raise the heart-rate slider to see the pump speed up. In a real body, exercise does exactly
        this to deliver more oxygen to working muscles.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Systems sort:</strong> ask students to group the organs by system — cardiovascular
        (heart), respiratory (lungs, trachea), digestive (stomach, liver, intestines), excretory
        (kidneys, bladder). This sets up the Organ Systems simulation.
      </p>
      <p>
        <strong>Left/right note:</strong> in a front-view diagram the patient's left is on the
        viewer's right — worth flagging before anatomy exams.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'gas-exchange',
      prompt: 'In which organ does oxygen enter the blood?',
      options: ['Liver', 'Lungs', 'Stomach', 'Kidneys'],
      correctIndex: 1,
      explanation:
        'The lungs are the site of gas exchange — oxygen diffuses into the blood and carbon dioxide diffuses out.',
    },
    {
      id: 'absorption',
      prompt: 'Most nutrient absorption from food takes place in the…',
      options: ['Stomach', 'Large intestine', 'Small intestine', 'Bladder'],
      correctIndex: 2,
      explanation:
        'The small intestine has an enormous folded surface area lined with villi, ideal for absorbing digested nutrients.',
    },
    {
      id: 'filter',
      prompt: 'Which organs filter waste from the blood to make urine?',
      options: ['Kidneys', 'Lungs', 'Liver', 'Heart'],
      correctIndex: 0,
      explanation:
        'The kidneys filter the blood, reclaim useful substances, and send waste as urine to the bladder.',
    },
  ],
})
