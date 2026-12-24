import { create } from 'zustand';
import { createInitialComposition, type Composition } from '@/components/composer/composition';

/**
 * The composed figure while the app is open. It lies outside of the composer page, so it is still there
 * when the user comes back from the editor.
 */
interface CompositionState {
  composition: Composition;
  edit: (change: (composition: Composition) => Partial<Composition>) => void;
}

export const useCompositionStore = create<CompositionState>((set) => ({
  composition: createInitialComposition(),
  edit: (change) => set(({ composition }) => ({ composition: { ...composition, ...change(composition) } })),
}));
