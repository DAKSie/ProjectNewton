import { Checkbox, RadioGroup, Slider } from '@/components/ui'
import { useSimulationStore } from '@/features/simulations/engine/store'
import type { AnySimulationDefinition } from '@/features/simulations/engine/types'

interface SimulationControlsProps {
  definition: AnySimulationDefinition
}

/**
 * Parameter Sliders (and toggles, and selects) — generated entirely from the
 * definition's parameter schema. A simulation never builds its own controls.
 */
export function SimulationControls({ definition }: SimulationControlsProps) {
  const params = useSimulationStore((s) => s.params)
  const setParam = useSimulationStore((s) => s.setParam)

  return (
    <>
      {definition.parameters.map((parameter) => (
        // data-intro lets an activity's introduction point at this exact control.
        <div key={parameter.id} data-intro={`param:${parameter.id}`}>
          {control(parameter)}
        </div>
      ))}
    </>
  )

  function control(parameter: AnySimulationDefinition['parameters'][number]) {
    switch (parameter.kind) {
      case 'slider':
        return (
          <Slider
            label={parameter.label}
            value={Number(params[parameter.id] ?? parameter.defaultValue)}
            onChange={(value) => setParam(parameter.id, value)}
            min={parameter.min}
            max={parameter.max}
            step={parameter.step ?? 1}
            {...(parameter.unit ? { unit: parameter.unit } : {})}
          />
        )
      case 'toggle':
        return (
          <Checkbox
            label={parameter.label}
            {...(parameter.description ? { description: parameter.description } : {})}
            checked={Boolean(params[parameter.id] ?? parameter.defaultValue)}
            onChange={(checked) => setParam(parameter.id, checked)}
          />
        )
      case 'select':
        return (
          <RadioGroup
            label={parameter.label}
            value={String(params[parameter.id] ?? parameter.defaultValue)}
            onChange={(value) => setParam(parameter.id, value)}
            options={parameter.options}
          />
        )
    }
  }
}
