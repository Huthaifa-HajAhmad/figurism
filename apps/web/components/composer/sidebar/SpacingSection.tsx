import { Sliders } from "lucide-react";
import type { CompositionControlProps } from "../composition";
import { RangeField } from "./RangeField";
import { SectionTitle } from "./SectionTitle";

export function SpacingSection({ composition, onChange }: CompositionControlProps) {
  const { gap, canvasHeight } = composition;

  return (
    <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
      <div className="flex items-center justify-between">
        <SectionTitle icon={Sliders}>Dimensions & Gap</SectionTitle>
      </div>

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
    </section>
  );
}
