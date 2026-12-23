import bladderArt from '@/assets/art/organ-bladder.svg?raw'
import heartArt from '@/assets/art/organ-heart-organ.svg?raw'
import intestineArt from '@/assets/art/organ-intestine.svg?raw'
import kidneysArt from '@/assets/art/organ-kidneys.svg?raw'
import liverArt from '@/assets/art/organ-liver.svg?raw'
import lungsArt from '@/assets/art/organ-lungs.svg?raw'
import stomachArt from '@/assets/art/organ-stomach.svg?raw'
import brainArt from '@/assets/art/brain.svg?raw'
import anatomicalHeartArt from '@/assets/art/anatomical-heart.svg?raw'
import { createSvgRenderer, type SvgPart } from '@/features/simulations/engine/svg'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Human Anatomy — a front-view body with the major organs in their real
 * places (heart left of centre, liver on the body's right, stomach on the
 * left, kidneys low at the back), each labelled when pressed. The heart pulses at the rate set by the slider and the lungs breathe,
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

  missions: [
    {
      id: 'heart',
      title: 'Find the organ that pumps your blood',
      hint: 'It sits in your chest, a little to the left, and it beats!',
      check: (_s, _p, ctx) => ctx.selected === 'heart',
    },
    {
      id: 'stomach',
      title: 'Find where food gets mixed with acid',
      hint: 'Look just under the ribs on the body’s left side.',
      check: (_s, _p, ctx) => ctx.selected === 'stomach',
    },
    {
      id: 'kidneys',
      title: 'Find the two organs that clean your blood',
      hint: 'They are shaped like beans, low in your back — one on each side.',
      check: (_s, _p, ctx) => ctx.selected === 'kidneys',
    },
  ],

  intro: {
    art: anatomicalHeartArt,
    hook: 'Find the organs hiding inside you!',
    steps: [{ target: 'stage', text: 'Press any organ to find out what it does.', doIt: true }],
  },

  createRenderer: createSvgRenderer<AnatomyState, AnatomyParams>({
    // Cropped to head + torso: the organs are the point, and bigger is easier to tap.
    viewBox: [12, 2, 76, 124],

    build(ctx) {
      ctx.setParts(PARTS)
      const ink =
        'stroke:#111;stroke-width:2px;vector-effect:non-scaling-stroke;stroke-linejoin:round'
      /*
       * Organs are real medical vector art (Health Icons, CC0; brain: Fluent
       * Emoji, MIT), colored and outlined in the app's style and placed where
       * they sit in the body (front view: the body's left is on YOUR right).
       */
      const organ = (
        part: string,
        markup: string,
        x: number,
        y: number,
        size: number,
        color: string,
      ) =>
        ctx.art(markup, {
          'data-part': part,
          x,
          y,
          width: size,
          height: size,
          style: `color:${color};stroke:#111;stroke-width:1px;vector-effect:non-scaling-stroke;paint-order:stroke`,
        })
      // Invisible, generous tap area so small organs are easy to hit with a finger.
      const slop = (part: string, cx: number, cy: number, r: number) =>
        ctx.el('circle', { 'data-part': part, cx, cy, r, style: 'fill:transparent' })

      // ---- Body silhouette ----
      ctx.el('path', {
        d: 'M50 3 C42 3 38 9 38 16 C38 23 42 28 45 29 L45 33 C37 34 27 36 24 42 C21 48 19 64 18 80 C17 90 16 100 18 108 L23 108 C23 98 25 86 27 74 L29 62 C30 72 30 86 31 96 C31 106 32 116 33 126 L67 126 C68 116 69 106 69 96 C70 86 70 72 71 62 L73 74 C75 86 77 98 77 108 L82 108 C84 100 83 90 82 80 C81 64 79 48 76 42 C73 36 63 34 55 33 L55 29 C58 28 62 23 62 16 C62 9 58 3 50 3 Z',
        style: `fill:var(--accent-soft);${ink}`,
      })

      // Back to front: large intestine frame, kidneys (they sit at the back),
      // small intestine, liver, stomach, bladder, lungs, heart, brain.
      ctx.el('path', {
        'data-part': 'large-intestine',
        d: 'M38 112 L38 96 Q38 90 44 90 L56 90 Q62 90 62 96 L62 110 Q62 114 58 114',
        style:
          'fill:none;stroke:#c98a3a;stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round',
      })
      organ('kidneys', kidneysArt, 31, 80, 38, '#7d3a22')
      organ('small-intestine', intestineArt, 39, 90, 22, '#f2c374')
      organ('liver', liverArt, 27, 64, 30, '#9a4f2c')
      organ('stomach', stomachArt, 50, 67, 20, '#f0b45c')
      organ('bladder', bladderArt, 42, 106, 16, '#e8cf47')
      const lungs = ctx.el('g', { 'data-part': 'lungs' })
      ctx.art(
        lungsArt,
        {
          x: 27,
          y: 27,
          width: 46,
          height: 46,
          style:
            'color:#f29aa8;stroke:#111;stroke-width:1px;vector-effect:non-scaling-stroke;paint-order:stroke',
        },
        lungs,
      )
      ctx.data.lungs = lungs
      const heart = ctx.el('g', { 'data-part': 'heart' })
      ctx.art(
        heartArt,
        {
          x: 46,
          y: 47,
          width: 17,
          height: 17,
          style:
            'color:#d93a4a;stroke:#111;stroke-width:1px;vector-effect:non-scaling-stroke;paint-order:stroke',
        },
        heart,
      )
      ctx.data.heart = heart
      ctx.art(brainArt, { 'data-part': 'brain', x: 39.5, y: 5, width: 21, height: 21 })

      // The windpipe is drawn inside the lungs art; give it its own tap zone.
      ctx.el('rect', {
        'data-part': 'trachea',
        x: 47.5,
        y: 27,
        width: 5,
        height: 15,
        style: 'fill:transparent',
      })
      // Tap slop for the small organs.
      slop('heart', 54.5, 56, 5.5)
      slop('kidneys', 35, 88, 5)
      slop('kidneys', 65, 88, 5)
      slop('stomach', 61, 77, 4.5)
      slop('bladder', 50, 115, 5)

      // ---- Heart-rate readout ----
      ctx.data.readout = ctx.text('', {
        x: 14,
        y: 10,
        style: 'fill:var(--ink);font:700 5px Andika,sans-serif',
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
