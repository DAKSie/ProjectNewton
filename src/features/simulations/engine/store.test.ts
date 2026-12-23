import { describe, expect, it } from 'vitest'

import { actionQueue, takeAction } from '@/features/simulations/engine/store'

describe('takeAction', () => {
  it('takes pressed actions in order, whichever button they are', () => {
    const actions = [{ id: 'roll1' }, { id: 'roll10' }, { id: 'roll100' }]
    // Regression: the last button used to be unreachable (the queue was
    // shifted once per candidate inside find()).
    actionQueue.push('roll100', 'roll1', 'nope')
    expect(takeAction(actions)?.id).toBe('roll100')
    expect(takeAction(actions)?.id).toBe('roll1')
    expect(takeAction(actions)).toBeNull()
    expect(takeAction(actions)).toBeUndefined()
  })
})
