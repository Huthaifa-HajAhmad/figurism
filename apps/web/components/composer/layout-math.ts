import { MultiPanelLayoutGrid, PanelLetterFormat } from '@/lib/figures/types';

export interface SlotLayoutBox {
  slotIndex: number;
  defaultLetter: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isLegendSlot?: boolean;
}

export interface CompositeLayoutOptions {
  splitRatioRow?: number; // 0.2 - 0.8, default 0.5
  splitRatioCol?: number; // 0.2 - 0.8, default 0.5
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

export function formatPanelLetter(letter: string, format: PanelLetterFormat = '(A)'): string {
  if (!letter) return '(A)';
  if (letter.toLowerCase() === 'legend') return 'Legend';
  const clean = letter.replace(/[^A-Za-z0-9]/g, '').toUpperCase() || 'A';
  switch (format) {
    case '(A)':
      return `(${clean})`;
    case 'A':
      return clean;
    case 'a':
      return clean.toLowerCase();
    case '(a)':
      return `(${clean.toLowerCase()})`;
    case 'A.':
      return `${clean}.`;
    case 'Panel A':
      return `Panel ${clean}`;
    case '[A]':
      return `[${clean}]`;
    case 'Fig. 1A':
      return `Fig. 1${clean}`;
    default:
      return `(${clean})`;
  }
}

export function computeCompositeLayout(
  layoutGrid: MultiPanelLayoutGrid,
  totalWidth: number,
  totalHeight: number,
  gap: number = 16,
  options?: CompositeLayoutOptions
): SlotLayoutBox[] {
  const safeGap = Math.max(0, gap);
  const splitRatioRow = Math.min(0.8, Math.max(0.2, options?.splitRatioRow ?? 0.5));
  const splitRatioCol = Math.min(0.8, Math.max(0.2, options?.splitRatioCol ?? 0.5));

  switch (layoutGrid) {
    case '1x2': {
      const leftW = Math.round((totalWidth - safeGap) * splitRatioCol);
      const rightW = totalWidth - safeGap - leftW;
      return [
        { slotIndex: 0, defaultLetter: 'A', x: 0, y: 0, width: leftW, height: totalHeight },
        { slotIndex: 1, defaultLetter: 'B', x: leftW + safeGap, y: 0, width: rightW, height: totalHeight },
      ];
    }

    case '2x1': {
      const topH = Math.round((totalHeight - safeGap) * splitRatioRow);
      const bottomH = totalHeight - safeGap - topH;
      return [
        { slotIndex: 0, defaultLetter: 'A', x: 0, y: 0, width: totalWidth, height: topH },
        { slotIndex: 1, defaultLetter: 'B', x: 0, y: topH + safeGap, width: totalWidth, height: bottomH },
      ];
    }

    case '2x2': {
      const leftW = Math.round((totalWidth - safeGap) * splitRatioCol);
      const rightW = totalWidth - safeGap - leftW;
      const topH = Math.round((totalHeight - safeGap) * splitRatioRow);
      const bottomH = totalHeight - safeGap - topH;
      return [
        { slotIndex: 0, defaultLetter: 'A', x: 0, y: 0, width: leftW, height: topH },
        { slotIndex: 1, defaultLetter: 'B', x: leftW + safeGap, y: 0, width: rightW, height: topH },
        { slotIndex: 2, defaultLetter: 'C', x: 0, y: topH + safeGap, width: leftW, height: bottomH },
        { slotIndex: 3, defaultLetter: 'D', x: leftW + safeGap, y: topH + safeGap, width: rightW, height: bottomH },
      ];
    }

    case '1_top_2_bottom': {
      const topH = Math.round((totalHeight - safeGap) * splitRatioRow);
      const bottomH = totalHeight - safeGap - topH;
      const panelWHalf = (totalWidth - safeGap) / 2;
      return [
        { slotIndex: 0, defaultLetter: 'A', x: 0, y: 0, width: totalWidth, height: topH },
        { slotIndex: 1, defaultLetter: 'B', x: 0, y: topH + safeGap, width: panelWHalf, height: bottomH },
        { slotIndex: 2, defaultLetter: 'C', x: panelWHalf + safeGap, y: topH + safeGap, width: panelWHalf, height: bottomH },
      ];
    }

    case '2_top_1_bottom': {
      const topH = Math.round((totalHeight - safeGap) * splitRatioRow);
      const bottomH = totalHeight - safeGap - topH;
      const panelWHalf = (totalWidth - safeGap) / 2;
      return [
        { slotIndex: 0, defaultLetter: 'A', x: 0, y: 0, width: panelWHalf, height: topH },
        { slotIndex: 1, defaultLetter: 'B', x: panelWHalf + safeGap, y: 0, width: panelWHalf, height: topH },
        { slotIndex: 2, defaultLetter: 'C', x: 0, y: topH + safeGap, width: totalWidth, height: bottomH },
      ];
    }

    case '2x3': {
      const panelW = (totalWidth - 2 * safeGap) / 3;
      const panelH = (totalHeight - safeGap) / 2;
      const slots: SlotLayoutBox[] = [];
      for (let i = 0; i < 6; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        slots.push({
          slotIndex: i,
          defaultLetter: LETTERS[i] || `P${i + 1}`,
          x: col * (panelW + safeGap),
          y: row * (panelH + safeGap),
          width: panelW,
          height: panelH,
        });
      }
      return slots;
    }

    case '3x1': {
      const panelH = (totalHeight - 2 * safeGap) / 3;
      return [
        { slotIndex: 0, defaultLetter: 'A', x: 0, y: 0, width: totalWidth, height: panelH },
        { slotIndex: 1, defaultLetter: 'B', x: 0, y: panelH + safeGap, width: totalWidth, height: panelH },
        { slotIndex: 2, defaultLetter: 'C', x: 0, y: 2 * (panelH + safeGap), width: totalWidth, height: panelH },
      ];
    }

    case '1x3': {
      const panelW = (totalWidth - 2 * safeGap) / 3;
      return [
        { slotIndex: 0, defaultLetter: 'A', x: 0, y: 0, width: panelW, height: totalHeight },
        { slotIndex: 1, defaultLetter: 'B', x: panelW + safeGap, y: 0, width: panelW, height: totalHeight },
        { slotIndex: 2, defaultLetter: 'C', x: 2 * (panelW + safeGap), y: 0, width: panelW, height: totalHeight },
      ];
    }

    case '3x2': {
      const panelW = (totalWidth - safeGap) / 2;
      const panelH = (totalHeight - 2 * safeGap) / 3;
      const slots: SlotLayoutBox[] = [];
      for (let i = 0; i < 6; i++) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        slots.push({
          slotIndex: i,
          defaultLetter: LETTERS[i] || `P${i + 1}`,
          x: col * (panelW + safeGap),
          y: row * (panelH + safeGap),
          width: panelW,
          height: panelH,
        });
      }
      return slots;
    }

    case 'genomics_trio_legend': {
      const leftW = Math.round((totalWidth - safeGap) * splitRatioCol);
      const rightW = totalWidth - safeGap - leftW;
      const topH = Math.round((totalHeight - safeGap) * splitRatioRow);
      const bottomH = totalHeight - safeGap - topH;
      return [
        { slotIndex: 0, defaultLetter: 'A', x: 0, y: 0, width: leftW, height: topH },
        { slotIndex: 1, defaultLetter: 'B', x: leftW + safeGap, y: 0, width: rightW, height: topH },
        { slotIndex: 2, defaultLetter: 'C', x: 0, y: topH + safeGap, width: leftW, height: bottomH },
        { slotIndex: 3, defaultLetter: 'Legend', x: leftW + safeGap, y: topH + safeGap, width: rightW, height: bottomH, isLegendSlot: true },
      ];
    }

    case '1_track_2_bottom': {
      const splitRatio = Math.min(0.8, Math.max(0.2, options?.splitRatioRow ?? 0.4));
      const topH = Math.round((totalHeight - safeGap) * splitRatio);
      const bottomH = totalHeight - safeGap - topH;
      const leftW = Math.round((totalWidth - safeGap) / 2);
      const rightW = totalWidth - safeGap - leftW;
      return [
        { slotIndex: 0, defaultLetter: 'A', x: 0, y: 0, width: totalWidth, height: topH },
        { slotIndex: 1, defaultLetter: 'B', x: 0, y: topH + safeGap, width: leftW, height: bottomH },
        { slotIndex: 2, defaultLetter: 'C', x: leftW + safeGap, y: topH + safeGap, width: rightW, height: bottomH },
      ];
    }

    default:
      return [];
  }
}

