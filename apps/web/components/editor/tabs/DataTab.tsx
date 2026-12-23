import React, { useId } from 'react';
import { CustomSelect, type SelectOption } from '@/components/ui/CustomSelect';
import { TemplateRegistry } from '@/lib/templates/registry';
import type { FigureEditor } from '../useFigureEditor';

const CHART_TYPES = TemplateRegistry.getAll().map(({ id, name }) => ({ value: id, label: name }));

interface ColumnFieldProps {
  label: React.ReactNode;
  labelColor?: string;
  value?: string;
  options: SelectOption[];
  placeholder: string;
  onChange: (column: string) => void;
}

function ColumnField({ label, labelColor = 'text-gray-600', value, ...select }: ColumnFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={`text-xs font-medium ${labelColor} block mb-1`}>{label}</label>
      <CustomSelect id={id} value={value || ''} size="sm" {...select} />
    </div>
  );
}

type SlotMappingProps = Pick<FigureEditor, 'template' | 'headers' | 'mappings' | 'setColumnMapping'>;

/** Connects the columns of the table to the roles ("slots") of the chart, such as x or p-value. */
function SlotMapping({ template, headers, mappings, setColumnMapping }: SlotMappingProps) {
  const { requiredSlots = [], optionalSlots = [] } = template?.dataRequirements ?? {};
  const columns = headers.map((header) => ({ value: header, label: header }));
  const fieldProps = (slot: string) => ({
    value: mappings[slot],
    onChange: (column: string) => setColumnMapping(slot, column),
  });

  return (
    <section className="space-y-3 pt-2 border-t border-gray-100">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-gray-600 block">Slot Mapping</span>
        <span className="text-[10px] text-[#0D7377] font-semibold bg-[#0D7377]/10 px-2 py-0.5 rounded">
          {template?.name || 'Dynamic'}
        </span>
      </div>

      {requiredSlots.map((slot) => (
        <ColumnField
          key={slot.name}
          label={<>{slot.label} <span className="text-red-500 font-bold">*</span></>}
          labelColor="text-gray-700"
          options={columns}
          placeholder={`Select ${slot.label}...`}
          {...fieldProps(slot.name)}
        />
      ))}

      {optionalSlots.map((slot) => (
        <ColumnField
          key={slot.name}
          label={<>{slot.label} <span className="text-gray-500 text-[10px]">(Optional)</span></>}
          options={[{ value: '', label: 'None / Default' }, ...columns]}
          placeholder="None (Auto)"
          {...fieldProps(slot.name)}
        />
      ))}

      {requiredSlots.length === 0 && optionalSlots.length === 0 && (
        <>
          <ColumnField label="X Axis Column" options={columns} placeholder="Select X column..." {...fieldProps('x')} />
          <ColumnField label="Y Axis Column" options={columns} placeholder="Select Y column..." {...fieldProps('y')} />
        </>
      )}
    </section>
  );
}

type DataTabProps = SlotMappingProps & Pick<FigureEditor, 'chartType' | 'changeChartType'>;

export function DataTab({ chartType, changeChartType, ...slotMapping }: DataTabProps) {
  const id = useId();
  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <label htmlFor={id} className="text-xs font-semibold uppercase tracking-wider text-gray-600 block">Chart Template</label>
        <CustomSelect id={id} value={chartType} onChange={changeChartType} options={CHART_TYPES} />
      </section>
      <SlotMapping {...slotMapping} />
    </div>
  );
}
