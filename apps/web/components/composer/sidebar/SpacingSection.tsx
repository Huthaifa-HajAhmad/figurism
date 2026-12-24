import { Panel, PanelHeader } from "@/components/editor/fields/Panel";
import type { CompositionControlProps } from "../composition";
import { RangeField } from "./RangeField";

export function SpacingSection({ composition, onChange }: CompositionControlProps) {
  const { gap, canvasHeight } = composition;

  return (
    <Panel>
      <PanelHeader title="Dimensions & Gap" />

      <RangeField
        label="Inter-Panel Gap"
        display={`${gap}px`}
        min={6}
        max={32}
        value={gap}
        onChange={(value) => onChange({ gap: value })}
      />

      <RangeField
        label="Total Height Budget"
        display={`${canvasHeight}px`}
        min={380}
        max={780}
        step={10}
        value={canvasHeight}
        onChange={(value) => onChange({ canvasHeight: value })}
      />
    </Panel>
  );
}
