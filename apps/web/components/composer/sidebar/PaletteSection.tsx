import { CheckboxField } from "@/components/editor/fields/CheckboxField";
import { Panel } from "@/components/editor/fields/Panel";
import { PalettePicker } from "@/components/editor/PalettePicker";
import type { CompositionControlProps } from "../composition";

export function PaletteSection({ composition, onChange }: CompositionControlProps) {
  return (
    <Panel>
      <CheckboxField
        label="Harmonize Palettes"
        textClassName="text-sm font-semibold"
        checked={composition.harmonizePalette}
        onChange={(harmonizePalette) => onChange({ harmonizePalette })}
      />

      {composition.harmonizePalette && (
        <div className="space-y-2">
          <span className="text-xs text-text-secondary block">
            Select color palette applied to all sub-panels:
          </span>
          <PalettePicker
            selectedId={composition.sharedPaletteId}
            onSelect={(id) => onChange({ sharedPaletteId: id })}
          />
        </div>
      )}
    </Panel>
  );
}
