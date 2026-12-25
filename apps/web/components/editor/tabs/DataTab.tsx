import React, { useId, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CustomSelect, type SelectOption } from '@/components/ui/CustomSelect';
import { LABEL_CLASS } from '@/components/ui/field';
import { TemplateRegistry } from '@/lib/templates/registry';
import { forgetColumn, isRemembered, readRemembered } from '@/lib/templates/remembered-columns';
import type { TemplateSlot } from '@/lib/templates/schema';
import { allSlots } from '@/lib/templates/slots';
import { Panel, PanelHeader } from '../fields/Panel';
import type { FigureEditor } from '../useFigureEditor';

const CHART_TYPES = TemplateRegistry.getAll().map(({ id, name }) => ({ value: id, label: name }));

interface ColumnFieldProps {
  label: React.ReactNode;
  value?: string;
  options: SelectOption[];
  placeholder: string;
  onChange: (column: string) => void;
}

function ColumnField({ label, value, ...select }: ColumnFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>{label}</label>
      <CustomSelect id={id} value={value || ''} size="sm" {...select} />
    </div>
  );
}

type SlotMappingProps = Pick<FigureEditor, 'template' | 'headers' | 'mappings' | 'setColumnMapping'>;

/** Says which columns come from earlier figures. The user can take that back. */
function RememberedNames({ template, mappings }: Pick<FigureEditor, 'template' | 'mappings'>) {
  // The list is in the browser and not in React, so the panel reads it again after a change.
  const [list, setList] = useState(readRemembered);
  const names = template ? allSlots(template).filter(({ name }) => mappings[name] && isRemembered(list, template, name, mappings[name])) : [];
  const forget = (slot: string) => {
    forgetColumn(template!, slot, mappings[slot]);
    setList(readRemembered());
  };
  return names.map(({ name, label }) => (
    <div key={name} className="flex items-center justify-between gap-3 text-xs text-text-secondary">
      <span>You used &ldquo;{mappings[name]}&rdquo; as &ldquo;{label}&rdquo; before, so this browser remembers it.</span>
      <Button onClick={() => forget(name)} aria-label={`Forget "${mappings[name]}" as ${label}`}>Forget</Button>
    </div>
  ));
}

/** Connects the columns of the table to the roles ("slots") of the chart, such as x or p-value. */
function SlotMapping({ template, headers, mappings, setColumnMapping }: SlotMappingProps) {
  const { requiredSlots = [], alternativeSlots = [], optionalSlots = [] } = template?.dataRequirements ?? {};
  const columns = headers.map((header) => ({ value: header, label: header }));
  const fieldProps = (slot: string) => ({
    value: mappings[slot],
    onChange: (column: string) => setColumnMapping(slot, column),
  });

  const requiredField = (slot: TemplateSlot) => (
    <ColumnField
      key={slot.name}
      label={<>{slot.label} <span className="text-error font-semibold">*</span></>}
      options={columns}
      placeholder={`Select ${slot.label}...`}
      {...fieldProps(slot.name)}
    />
  );

  return (
    <Panel>
      <PanelHeader title="Slot Mapping">
        <Badge>{template?.name || 'Dynamic'}</Badge>
      </PanelHeader>

      {requiredSlots.map(requiredField)}
      {alternativeSlots.length > 0 && <p className="text-xs text-text-secondary">or, for another kind of table:</p>}
      {alternativeSlots.map(requiredField)}

      {optionalSlots.map((slot) => (
        <ColumnField
          key={slot.name}
          label={<>{slot.label} <span className="font-normal text-text-secondary">(Optional)</span></>}
          options={[{ value: '', label: 'None / Default' }, ...columns]}
          placeholder="None (Auto)"
          {...fieldProps(slot.name)}
        />
      ))}

      <RememberedNames template={template} mappings={mappings} />

      {requiredSlots.length === 0 && optionalSlots.length === 0 && (
        <>
          <ColumnField label="X Axis Column" options={columns} placeholder="Select X column..." {...fieldProps('x')} />
          <ColumnField label="Y Axis Column" options={columns} placeholder="Select Y column..." {...fieldProps('y')} />
        </>
      )}
    </Panel>
  );
}

type DataTabProps = SlotMappingProps & Pick<FigureEditor, 'chartType' | 'changeChartType'>;

export function DataTab({ chartType, changeChartType, ...slotMapping }: DataTabProps) {
  const id = useId();
  return (
    <div className="space-y-5">
      <Panel>
        <label htmlFor={id} className="block text-sm font-semibold">Chart Template</label>
        <CustomSelect id={id} value={chartType} onChange={changeChartType} options={CHART_TYPES} />
      </Panel>
      <SlotMapping {...slotMapping} />
    </div>
  );
}
