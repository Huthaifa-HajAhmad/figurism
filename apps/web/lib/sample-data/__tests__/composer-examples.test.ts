import { describe, expect, it } from 'vitest';
import { TemplateRegistry } from '@/lib/templates/registry';
import { COMPOSER_EXAMPLES } from '../composer-examples';

describe('COMPOSER_EXAMPLES', () => {
  it.each(COMPOSER_EXAMPLES.map((example) => [example.templateId, example] as const))(
    '%s has a column for every required role',
    (id, example) => {
      for (const slot of TemplateRegistry.getById(id)!.dataRequirements.requiredSlots) {
        expect(example.columnMappings[slot.name], slot.name).toBeTruthy();
      }
    }
  );
});
