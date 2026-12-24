import { expect, it } from 'vitest';
import { TemplateRegistry } from '@/lib/templates/registry';
import { allSlots } from '@/lib/templates/slots';
import { axisOfSlot, hasAxisLimits } from '../chart-kind';

it.each(TemplateRegistry.getAll().map(({ id }) => id))('knows a slot for every axis with limits, so that another column resets them: %s', (id) => {
  const axes = allSlots(TemplateRegistry.getById(id)!).map((slot) => axisOfSlot(slot.name));
  for (const axis of ['x', 'y'] as const) if (hasAxisLimits(id, axis)) expect(axes).toContain(axis);
});
