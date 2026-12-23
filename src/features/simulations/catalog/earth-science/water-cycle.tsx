import cloudArt from '@/assets/art/cloud.svg?raw'
import rainCloudArt from '@/assets/art/cloud-with-rain.svg?raw'
import dropArt from '@/assets/art/droplet.svg?raw'
import mountainArt from '@/assets/art/snow-capped-mountain.svg?raw'
import rainbowArt from '@/assets/art/rainbow.svg?raw'
import snowArt from '@/assets/art/snowflake.svg?raw'
import sunArt from '@/assets/art/sun.svg?raw'
import treeArt from '@/assets/art/deciduous-tree.svg?raw'
import waveArt from '@/assets/art/water-wave.svg?raw'
import { drawArt } from '@/features/simulations/engine/art'
import { createCanvas2DRenderer } from '@/features/simulations/engine/canvas2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Water Cycle — evaporation, condensation, precipitation, runoff. Sunlight
 * lifts water from the sea into a cloud; wind carries the cloud over the
 * land; over the 2 km mountain the air is colder (about 6.5 °C per km —
 * the standard lapse rate), so the cloud rains, or snows if the peak is
 * below 0 °C. Rain plus strong sunshine paints a rainbow.
 */

const PEAK_KM = 2
const LAPSE = 6.5 // °C colder per km of height

interface CycleState {
  /** Cloud position across the scene (0 = left edge, 1 = right edge). */
  x: number
  /** Water held in the cloud (0–100). */
  water: number
  raining: boolean
  snowing: boolean
  rainOnLand: number
  snowOnPeak: number
  /** Falling drops/flakes and rising vapor, for the picture. */
  bits: Array<{ x: number; y: number; up: boolean }>
}

type CycleParams = {
  sun: number
  wind: number
  temperature: number
}

export const peakTemperature = (p: CycleParams) => p.temperature - LAPSE * PEAK_KM
export const overMountain = (x: number) => x > 0.6 && x < 0.92
export const rainbow = (s: CycleState, p: CycleParams) => s.raining && p.sun >= 60

const fresh = (): CycleState => ({
  x: 0.12,
  water: 0,
  raining: false,
  snowing: false,
  rainOnLand: 0,
  snowOnPeak: 0,
  bits: [],
})

export default defineSimulation<CycleState, CycleParams>({
  id: 'water-cycle',
  subjectId: 'earth-science',
  title: 'Water Cycle',
  summary: 'Heat the sea, blow the clouds, and make rain, snow — and a rainbow.',
  description:
    'Follow one cloud: the Sun lifts water out of the sea, the wind carries it to the mountain, and the cold air up high squeezes it out as rain or snow that runs back to the sea.',
  difficulty: 'beginner',

  parameters: [
    {
      kind: 'slider',
      id: 'sun',
      label: 'Sunshine',
      min: 0,
      max: 100,
      step: 5,
      unit: '%',
      defaultValue: 40,
    },
    {
      kind: 'slider',
      id: 'wind',
      label: 'Wind',
      min: 0,
      max: 100,
      step: 5,
      unit: '%',
      defaultValue: 0,
    },
    {
      kind: 'slider',
      id: 'temperature',
      label: 'Air temperature by the sea',
      min: -10,
      max: 30,
      step: 1,
      unit: '°C',
      defaultValue: 20,
    },
  ],
  resetOnParamChange: false,

  init: fresh,
  step: (state, dt, p) => {
    const s = state
    // Evaporation: water rises from the sea into the cloud while it is over the sea.
    if (s.x < 0.5) s.water = Math.min(100, s.water + (p.sun / 100) * 6 * dt)
    // Wind carries the cloud; past the mountain it fades and a new one forms at sea.
    s.x += (p.wind / 100) * 0.06 * dt
    if (s.x > 1.05) Object.assign(s, { x: 0.12, water: 0 })

    // Precipitation: cold air over the mountain, or a cloud too full to hold more.
    const pouring = (overMountain(s.x) && s.water > 20) || s.water >= 100
    const snow = pouring && overMountain(s.x) && peakTemperature(p) < 0
    s.raining = pouring && !snow
    s.snowing = snow
    if (pouring) {
      s.water = Math.max(0, s.water - 6 * dt)
      if (snow) s.snowOnPeak += 6 * dt
      else if (overMountain(s.x)) s.rainOnLand += 6 * dt
    }

    // Picture bits: drops/flakes fall from the cloud, vapor rises from the sea.
    if (pouring && Math.random() < 30 * dt)
      s.bits.push({ x: s.x + (Math.random() - 0.5) * 0.12, y: 0.32, up: false })
    if (p.sun > 0 && Math.random() < (p.sun / 100) * 12 * dt)
      s.bits.push({ x: 0.05 + Math.random() * 0.4, y: 0.92, up: true })
    for (const b of s.bits) b.y += (b.up ? -0.12 : 0.5) * dt
    s.bits = s.bits.filter((b) => (b.up ? b.y > 0.35 : b.y < 0.9))
    return s
  },

  missions: [
    {
      id: 'rain',
      title: 'Make it rain on the mountain',
      hint: 'The cloud fills up over the sea. Then blow it to the mountain with the wind!',
      check: (s) => s.rainOnLand > 3,
    },
    {
      id: 'snow',
      title: 'Make it snow on the mountain top',
      hint: 'Up high it is 13 °C colder. Cool the air until the peak drops below 0 °C.',
      check: (s) => s.snowOnPeak > 3,
    },
    {
      id: 'rainbow',
      title: 'Make a rainbow',
      hint: 'Rainbows need two things at once: rain AND strong sunshine.',
      check: (s, p) => rainbow(s, p),
    },
  ],

  intro: {
    art: rainCloudArt,
    hook: 'Where does rain come from?',
    steps: [
      { target: 'param:sun', text: 'The Sun lifts water into the sky — turn it up.', doIt: true },
      { target: 'param:wind', text: 'Now blow the cloud toward the mountain.', doIt: true },
    ],
  },

  createRenderer: createCanvas2DRenderer<CycleState, CycleParams>({
    draw(ctx, view, s, p) {
      const ink = themeColor('--ink')
      const W = view.width
      const H = view.height
      const unit = Math.min(W / 6, H / 3.4) // art size scale

      // Sea (left) and land (right)
      const seaY = H * 0.78
      ctx.fillStyle = '#4f9ee8'
      ctx.fillRect(0, seaY, W * 0.5, H - seaY)
      ctx.fillStyle = '#8fd47a'
      ctx.fillRect(W * 0.5, seaY - 6, W * 0.5, H - seaY + 6)
      ctx.strokeStyle = '#111'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(0, seaY)
      ctx.lineTo(W * 0.5, seaY)
      ctx.lineTo(W * 0.5, seaY - 6)
      ctx.lineTo(W, seaY - 6)
      ctx.stroke()
      for (let i = 0; i < 3; i++)
        drawArt(ctx, waveArt, W * (0.09 + i * 0.15), seaY - unit * 0.18, unit * 0.55)

      // Mountain + trees + the river running back to the sea
      const mx = W * 0.76
      drawArt(ctx, mountainArt, mx, seaY - unit * 0.7, unit * 1.9)
      drawArt(ctx, treeArt, W * 0.56, seaY - unit * 0.3, unit * 0.6)
      drawArt(ctx, treeArt, W * 0.96, seaY - unit * 0.3, unit * 0.55)
      if (s.rainOnLand > 0) {
        ctx.strokeStyle = '#4f9ee8'
        ctx.lineWidth = 3 + Math.min(5, s.rainOnLand / 10)
        ctx.beginPath()
        ctx.moveTo(mx - unit * 0.3, seaY - 4)
        ctx.quadraticCurveTo(W * 0.6, seaY + 8, W * 0.5, seaY + 4)
        ctx.stroke()
      }

      // Sun grows with sunshine
      drawArt(ctx, sunArt, unit * 0.6, unit * 0.6, unit * (0.5 + (p.sun / 100) * 0.6))

      // Rainbow behind the cloud while it rains in the sunshine
      const cx = s.x * W
      const cy = H * 0.26
      if (rainbow(s, p)) drawArt(ctx, rainbowArt, cx + unit * 0.4, cy + unit * 0.45, unit * 1.6)

      // Vapor rising, rain/snow falling
      for (const b of s.bits) {
        if (b.up) {
          // Vapor is invisible gas: faint dots fading as they rise, not drops.
          ctx.fillStyle = `rgba(120, 170, 220, ${Math.max(0, (b.y - 0.35) * 0.8)})`
          ctx.beginPath()
          ctx.arc(b.x * W, b.y * H, 2.5, 0, Math.PI * 2)
          ctx.fill()
        } else drawArt(ctx, s.snowing ? snowArt : dropArt, b.x * W, b.y * H, unit * 0.2)
      }

      // The cloud, bigger as it fills
      const size = unit * (0.7 + (s.water / 100) * 0.7)
      drawArt(ctx, s.raining || s.snowing ? rainCloudArt : cloudArt, cx, cy, size)

      // Labels for the stages of the cycle
      ctx.fillStyle = ink
      ctx.font = '700 13px Andika, sans-serif'
      ctx.textAlign = 'left'
      ctx.fillText(
        `cloud ${Math.round(s.water)}% full · peak ${peakTemperature(p).toFixed(0)} °C`,
        12,
        H - 8,
      )
      ctx.textAlign = 'center'
      ctx.font = '700 15px Fredoka, Andika, sans-serif'
      const stage = s.snowing
        ? 'Snow! (precipitation)'
        : s.raining
          ? 'Rain! (precipitation)'
          : s.water > 20
            ? 'A cloud forms (condensation)'
            : p.sun > 0
              ? 'Water rises (evaporation)'
              : 'No sun, no evaporation'
      ctx.fillText(stage, W / 2, 22)
    },
  }),

  formula: {
    name: 'Air cools as it rises',
    formula: <span>T(top) = T(sea) − 6.5 × height in km</span>,
    description:
      'Rising air cools by about 6.5 °C for every kilometre. On a 2 km mountain that is 13 °C colder — cold enough to squeeze water out of a cloud, and below 0 °C it falls as snow.',
    variables: [{ symbol: 'T', name: 'Air temperature', unit: '°C' }],
  },

  explanation: (
    <>
      <p>
        <strong>Evaporation:</strong> the Sun warms the sea and turns some water into invisible
        vapor that rises into the air.
      </p>
      <p>
        <strong>Condensation:</strong> high up, the air is cold and the vapor turns back into tiny
        droplets — a cloud.
      </p>
      <p>
        <strong>Precipitation:</strong> when a cloud is pushed up a cold mountainside, the droplets
        grow heavy and fall as rain, or as snow if it is below freezing.
      </p>
      <p>
        <strong>Runoff:</strong> rivers carry the water back to the sea, and the cycle starts again.
        The same water has been going round for billions of years!
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Model:</strong> a single cloud and a fixed 2 km peak. Real clouds also form without
        mountains (warm fronts, rising warm air); the mountain case is the clearest to see.
      </p>
      <p>
        <strong>Rainbows:</strong> they need sunlight behind you and rain in front — the sim only
        checks “rain + strong sun”, a good point to refine with older students.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'evap',
      prompt: 'What lifts water from the sea into the sky?',
      options: ['The wind', 'The Sun’s heat', 'Fish', 'The Moon'],
      correctIndex: 1,
      explanation: 'Sunlight warms the water so it evaporates into vapor.',
    },
    {
      id: 'mountain',
      prompt: 'Why do mountains often get rain or snow?',
      options: [
        'Mountains attract water',
        'Air cools as it rises over them, so clouds drop their water',
        'Mountains are closer to the Sun',
        'Trees make rain',
      ],
      correctIndex: 1,
      explanation: 'Rising air cools, and cold air cannot hold as much water vapor.',
    },
    {
      id: 'order',
      prompt: 'Which order is right?',
      options: [
        'Rain → evaporation → cloud',
        'Evaporation → condensation (cloud) → precipitation',
        'Cloud → evaporation → snow',
        'Precipitation → sun → wind',
      ],
      correctIndex: 1,
      explanation: 'Water evaporates, condenses into clouds, then falls as precipitation.',
    },
  ],
})
