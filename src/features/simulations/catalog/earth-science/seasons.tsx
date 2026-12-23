import earthArt from '@/assets/art/globe-showing-americas.svg?raw'
import sunArt from '@/assets/art/sun.svg?raw'
import { drawArt } from '@/features/simulations/engine/art'
import { createCanvas2DRenderer } from '@/features/simulations/engine/canvas2d'
import { themeColor } from '@/features/simulations/engine/theme'
import { defineSimulation } from '@/features/simulations/engine/types'

/*
 * Seasons — it's the tilt, not the distance. The Sun's declination follows
 * δ = tilt × sin(360° × (day − 80) / 365.25) (zero at the March equinox);
 * the noon Sun height is 90° − |latitude − δ| and day length comes from the
 * sunrise hour angle: cos H = −tan(latitude) × tan(δ). Earth's real axial
 * tilt is 23.44°.
 */

const RAD = Math.PI / 180
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const PLACES: Record<string, { label: string; lat: number; where: string }> = {
  equator: { label: 'Equator', lat: 0, where: 'Quito, Singapore' },
  mid: { label: '40° north', lat: 40, where: 'New York, Madrid, Beijing' },
  arctic: { label: '70° north', lat: 70, where: 'Northern Norway' },
  south: { label: '35° south', lat: -35, where: 'Sydney, Buenos Aires' },
}

interface SeasonState {
  ready: boolean
}

type SeasonParams = {
  month: number
  latitude: string
  tilt: number
}

/** Sun declination, noon Sun height, and hours of daylight for these settings. */
export function sunAt(p: SeasonParams): { decl: number; noon: number; daylight: number } {
  const day = (p.month - 1) * 30.44 + 15 // middle of the month
  const decl = p.tilt * Math.sin((2 * Math.PI * (day - 80)) / 365.25)
  const lat = (PLACES[p.latitude] ?? PLACES.mid!).lat
  const x = -Math.tan(lat * RAD) * Math.tan(decl * RAD)
  const daylight = x <= -1 ? 24 : x >= 1 ? 0 : (2 * Math.acos(x)) / RAD / 15
  return { decl, noon: 90 - Math.abs(lat - decl), daylight }
}

export default defineSimulation<SeasonState, SeasonParams>({
  id: 'seasons',
  subjectId: 'earth-science',
  title: 'Seasons',
  summary: 'Spin through the year and discover what really makes summer and winter.',
  description:
    'Earth’s axis is tilted. Move through the months, pick a place on Earth, and watch how high the Sun climbs and how long the days last — then remove the tilt and see what happens.',
  difficulty: 'intermediate',

  parameters: [
    { kind: 'slider', id: 'month', label: 'Month', min: 1, max: 12, step: 1, defaultValue: 3 },
    {
      kind: 'select',
      id: 'latitude',
      label: 'Place on Earth',
      defaultValue: 'mid',
      options: Object.entries(PLACES).map(([value, p]) => ({
        value,
        label: p.label,
        description: p.where,
      })),
    },
    {
      kind: 'slider',
      id: 'tilt',
      label: 'Earth’s tilt',
      min: 0,
      max: 45,
      step: 0.5,
      unit: '°',
      defaultValue: 23.5,
    },
  ],
  resetOnParamChange: false,

  init: () => ({ ready: true }),
  step: (state) => state,

  missions: [
    {
      id: 'summer',
      title: 'Make a long summer day up north (14½+ hours of light)',
      hint: 'At 40° north, the longest days come in June.',
      check: (_s, p) => p.latitude === 'mid' && sunAt(p).daylight >= 14.5,
    },
    {
      id: 'midnight-sun',
      title: 'Find a place where the Sun never sets',
      hint: 'Go far north in the summer. Near the pole, summer days last 24 hours!',
      check: (_s, p) => sunAt(p).daylight >= 23.99,
    },
    {
      id: 'no-seasons',
      title: 'Take away the seasons: stand Earth up straight',
      hint: 'Seasons come from the tilt. Set the tilt to 0° and check the day length.',
      check: (_s, p) => p.tilt === 0,
    },
  ],

  intro: {
    art: earthArt,
    hook: 'What really makes summer and winter?',
    steps: [
      { target: 'param:month', text: 'Move through the year to June.', doIt: true },
      { target: 'param:latitude', text: 'Now pick a place on Earth.', doIt: true },
    ],
  },

  createRenderer: createCanvas2DRenderer<SeasonState, SeasonParams>({
    draw(ctx, view, _state, params) {
      const ink = themeColor('--ink')
      const muted = themeColor('--ink-muted')
      const { decl, noon, daylight } = sunAt(params)
      const place = PLACES[params.latitude] ?? PLACES.mid!

      // Sun on the left, parallel rays to Earth.
      // Earth sits above a full-width day/night bar (fits a 375px phone).
      const cy = (view.height - 54) * 0.55 + 14
      const R = Math.min((view.height - 54) * 0.32, view.width * 0.22)
      const cx = view.width * 0.5
      const sunSize = Math.min(70, view.height * 0.25)
      drawArt(ctx, sunArt, sunSize * 0.5, cy, sunSize)
      ctx.strokeStyle = 'rgba(255, 190, 50, 0.85)'
      ctx.lineWidth = 2
      for (let i = -3; i <= 3; i++) {
        const y = cy + (i * R) / 3
        ctx.beginPath()
        ctx.moveTo(sunSize, y)
        ctx.lineTo(cx - Math.sqrt(Math.max(0, R * R - (y - cy) ** 2)), y)
        ctx.stroke()
      }

      // Earth, axis tipped toward (+) or away from (−) the Sun by the declination.
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(-decl * RAD)
      drawArt(ctx, earthArt, 0, 0, (R * 32) / 14)
      ctx.strokeStyle = ink
      ctx.lineWidth = 2.5
      ctx.setLineDash([6, 5])
      ctx.beginPath()
      ctx.moveTo(0, -R * 1.3)
      ctx.lineTo(0, R * 1.3)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = ink
      ctx.font = '700 13px Andika, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('N', 0, -R * 1.3 - 6)
      ctx.restore()
      // Night: the half facing away from the Sun.
      ctx.fillStyle = 'rgba(17, 17, 17, 0.5)'
      ctx.beginPath()
      ctx.arc(cx, cy, R, -Math.PI / 2, Math.PI / 2)
      ctx.fill()
      ctx.strokeStyle = '#111'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(cx, cy, R, 0, Math.PI * 2)
      ctx.stroke()

      // "You" at your latitude on the noon side, with your horizon and the Sun's height.
      const a = (place.lat - decl) * RAD
      const px = cx - R * Math.cos(a)
      const py = cy - R * Math.sin(a)
      const tx = -Math.sin(a)
      const ty = Math.cos(a)
      ctx.strokeStyle = ink
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(px - tx * 26, py + ty * 26)
      ctx.lineTo(px + tx * 26, py - ty * 26)
      ctx.stroke()
      ctx.fillStyle = '#e0455b'
      ctx.strokeStyle = '#111'
      ctx.beginPath()
      ctx.arc(px, py, 7, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()

      // Readouts, then the 24-hour bar: daylight in yellow, night in navy.
      ctx.textAlign = 'left'
      ctx.fillStyle = ink
      ctx.font = '700 18px Fredoka, Andika, sans-serif'
      ctx.fillText(`${MONTHS[params.month - 1]} · ${place.label}`, 12, 24)
      ctx.fillStyle = muted
      ctx.font = '700 13px Andika, sans-serif'
      ctx.fillText(`noon Sun height ${Math.max(0, noon).toFixed(0)}°`, 12, 44)
      const barW = view.width - 24
      const by = view.height - 30
      const dayW = (barW * daylight) / 24
      ctx.fillStyle = '#ffd23f'
      ctx.fillRect(12, by, dayW, 22)
      ctx.fillStyle = '#26305c'
      ctx.fillRect(12 + dayW, by, barW - dayW, 22)
      ctx.strokeStyle = '#111'
      ctx.lineWidth = 2.5
      ctx.strokeRect(12, by, barW, 22)
      ctx.font = '700 13px Andika, sans-serif'
      ctx.fillStyle = ink
      ctx.fillText(`${daylight.toFixed(1)} h day`, 12, by - 6)
      ctx.textAlign = 'right'
      ctx.fillText(`${(24 - daylight).toFixed(1)} h night`, view.width - 12, by - 6)
    },
  }),

  formula: {
    name: 'How high the noon Sun climbs',
    formula: <span>height = 90° − |latitude − δ|</span>,
    description:
      'δ (declination) is how far north of the equator the Sun is overhead: +23.4° in June, 0° at the equinoxes, −23.4° in December — all because of the tilt.',
    variables: [
      { symbol: 'δ', name: 'Sun’s declination = tilt × sin(time of year)', unit: 'degrees' },
    ],
  },

  explanation: (
    <>
      <p>
        Earth spins on an axis that is <strong>tilted</strong> by about 23½°. As Earth travels
        around the Sun, first the north and then the south leans toward the Sun.
      </p>
      <p>
        When your half leans toward the Sun, the Sun climbs <strong>higher</strong> and stays up{' '}
        <strong>longer</strong>. Its light hits the ground more directly — that is summer.
      </p>
      <p>
        It is not about distance: Earth is actually closest to the Sun in early January — winter in
        the north! Set the tilt to 0° and the seasons disappear.
      </p>
    </>
  ),

  teacherNotes: (
    <>
      <p>
        <strong>Misconception check:</strong> ask “why is it summer?” before and after. The distance
        answer is the most common one; the tilt-to-0° experiment is the cleanest counterexample.
      </p>
      <p>
        <strong>Model notes:</strong> day length ignores atmospheric refraction and the Sun’s disc
        size (real days are a few minutes longer). Mid-month dates are used.
      </p>
    </>
  ),

  quiz: [
    {
      id: 'cause',
      prompt: 'What mainly causes the seasons?',
      options: [
        'Earth gets closer to the Sun in summer',
        'Earth’s tilted axis',
        'The Sun gets hotter in summer',
        'The Moon',
      ],
      correctIndex: 1,
      explanation: 'The tilt changes how high the Sun climbs and how long it stays up.',
    },
    {
      id: 'south',
      prompt: 'When it is summer in the north (June), in Australia it is…',
      options: ['Summer too', 'Winter', 'Always spring', 'Night all day'],
      correctIndex: 1,
      explanation: 'When the north leans toward the Sun, the south leans away.',
    },
    {
      id: 'midnight',
      prompt: 'Why can the Sun stay up all day and night near the North Pole in summer?',
      options: [
        'The pole leans toward the Sun, so it never turns into darkness',
        'There is a second sun',
        'Earth stops spinning',
        'Snow reflects the light',
      ],
      correctIndex: 0,
      explanation:
        'Tilted toward the Sun, the whole polar region stays in sunlight as Earth spins.',
    },
  ],
})
