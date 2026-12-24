import { Panel, PanelHeader } from "@/components/editor/fields/Panel";
import { usePrintSize } from "@/components/editor/fields/print-size";
import { ChoiceGroup } from "@/components/ui/ChoiceGroup";
import { LABEL_CLASS } from "@/components/ui/field";
import type { PanelLetterFormat } from "@/lib/figures/types";
import type { CompositionControlProps } from "../composition";
import { RangeField } from "./RangeField";

const LETTER_FORMATS = (["(A)", "A", "Fig. 1A", "a", "(a)", "A.", "Panel A", "[A]"] satisfies PanelLetterFormat[]).map(
  (format) => ({ value: format, label: format })
);

const FONT_FAMILIES = [
  { value: "serif", label: "Serif" },
  { value: "sans", label: "Sans" },
] as const;

export function LetteringSection({ composition, onChange }: CompositionControlProps) {
  const { panelLetterFormat, panelLetterFontSize, panelLetterFontFamily } = composition;
  const printSize = usePrintSize();

  return (
    <Panel>
      <PanelHeader title="Panel Lettering">
        <ChoiceGroup
          label="Font of the letters"
          options={FONT_FAMILIES}
          value={panelLetterFontFamily}
          onChange={(value) => onChange({ panelLetterFontFamily: value })}
        />
      </PanelHeader>
      <div>
        <span className={LABEL_CLASS}>Lettering Format</span>
        <ChoiceGroup
          label="Lettering Format"
          options={LETTER_FORMATS}
          value={panelLetterFormat}
          onChange={(value) => onChange({ panelLetterFormat: value })}
          className="grid-cols-4"
        />
      </div>
      <RangeField
        label="Font Size"
        display={printSize(panelLetterFontSize)}
        min={10}
        max={28}
        value={panelLetterFontSize}
        onChange={(value) => onChange({ panelLetterFontSize: value })}
      />
    </Panel>
  );
}
