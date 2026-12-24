import { CheckboxField } from "@/components/editor/fields/CheckboxField";
import { Panel } from "@/components/editor/fields/Panel";
import type { Composer } from "../useComposer";

function LegendNote({ legend }: Pick<Composer, "legend">) {
  if (!legend) return <>No panel has groups with their own colors, so there is no legend to show.</>;
  if (legend.hasRepeatedColors) {
    return <>There are {legend.items.length} groups, more than there are clearly different colors. Some groups share a color.</>;
  }
  return <>A group has the same color in every panel.</>;
}

export function LegendSection({ composer: { composition, legend, change } }: { composer: Composer }) {
  return (
    <Panel>
      <CheckboxField
        label="Shared legend"
        textClassName="text-sm font-semibold"
        checked={composition.sharedLegend}
        onChange={(sharedLegend) => change({ sharedLegend })}
      />
      {composition.sharedLegend && (
        <p role="status" className="text-xs text-text-secondary"><LegendNote legend={legend} /></p>
      )}
    </Panel>
  );
}
