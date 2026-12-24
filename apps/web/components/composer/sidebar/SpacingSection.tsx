import { Panel, PanelHeader } from "@/components/editor/fields/Panel";
import { pxToMm } from "@/lib/charts/resolve-dimensions";
import type { CompositionControlProps } from "../composition";
import { RangeField } from "./RangeField";

export function SpacingSection({ composition, onChange }: CompositionControlProps) {
  const { gap, canvasHeight } = composition;

  return (
    <Panel>
      <PanelHeader title="Height and gap" />

      <RangeField
        label="Gap between panels"
        display={`${pxToMm(gap).toFixed(1)} mm`}
        min={6}
        max={32}
        value={gap}
        onChange={(value) => onChange({ gap: value })}
      />

      <RangeField
        label="Height of the figure"
        display={`${Math.round(pxToMm(canvasHeight))} mm`}
        min={200}
        max={930}
        step={10}
        value={canvasHeight}
        onChange={(value) => onChange({ canvasHeight: value })}
      />
    </Panel>
  );
}
