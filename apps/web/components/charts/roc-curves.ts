import { group } from 'd3';
import { describeLeftOut, describeUnusedValues } from '@/lib/charts/left-out';
import { hasBothResults, parseOutcomes, readScoreGroups, rocCurve, scoreCurve, type RocPoint } from '@/lib/charts/roc';
import { pickColumn, readLabel, readNumber, type Row } from '@/lib/charts/values';

export interface NamedCurve {
  /** The name of the model. It is empty when the table has no models. */
  name: string;
  points: RocPoint[];
  auc: number;
  interval: [number, number] | null;
}

interface RocData {
  curves: NamedCurve[];
  notes: string[];
}

const isRate = (value: number) => value >= 0 && value <= 1;

/** Reads the curves of a figure from finished rates or from one score for each patient. A text says what is wrong with the data. */
export function readRocData(data: Row[], mappings: Record<string, string> = {}, isLowerEvent = false): RocData | string {
  const model = pickColumn(data, mappings.group, ['model']);
  const [score, outcome] = [pickColumn(data, mappings.score, []), pickColumn(data, mappings.outcome, [])];
  if (score && outcome) return readScores(data, { score, outcome, group: model }, isLowerEvent);

  const [fpr, tpr] = [pickColumn(data, mappings.fpr, ['fpr']), pickColumn(data, mappings.tpr, ['tpr'])];
  if (fpr && tpr) return readRates(data, { fpr, tpr, model });
  return 'Choose the columns with the false and the true positive rate, or with a score and the true result of each patient.';
}

function readRates(data: Row[], { fpr, tpr, model }: { fpr: string; tpr: string; model?: string }): RocData | string {
  const hasOtherNumbers = data.some((row) =>
    [row[fpr], row[tpr]].map(readNumber).some((value) => value !== null && !isRate(value))
  );
  if (hasOtherNumbers) return 'Choose columns with rates between 0 and 1. Percentages must be divided by 100.';

  const points = data.flatMap((row) => {
    const [x, y] = [readNumber(row[fpr]), readNumber(row[tpr])];
    return x !== null && y !== null ? [{ fpr: x, tpr: y, name: (model && readLabel(row[model])) || '' }] : [];
  });
  if (points.length === 0) return 'Choose columns with rates between 0 and 1.';

  const byModel = group(points, ({ name }) => name);
  return {
    // Rates do not say how many patients there were, so they have no confidence interval.
    curves: [...byModel].map(([name, list]) => ({ name, ...rocCurve(list.map((point) => ({ fpr: point.fpr, tpr: point.tpr }))), interval: null })),
    // The area under the curve needs exact values. A row without a model name still belongs to a curve.
    notes: describeUnusedValues(data, { values: [fpr, tpr], names: [] }),
  };
}

function readScores(data: Row[], columns: { score: string; outcome: string; group?: string }, isLowerEvent: boolean): RocData | string {
  const outcomes = parseOutcomes(data.map((row) => row[columns.outcome]));
  if (outcomes.every((outcome) => outcome === null)) {
    return 'The true result must be 1 or 0, or words such as yes and no, or case and control.';
  }
  const groups = readScoreGroups(data, columns);
  const drawn = groups.filter(hasBothResults);
  if (drawn.length === 0) return 'A ROC curve needs patients with and without the event, and a score for each of them.';

  const curves = drawn.map(({ name, cases }) => ({ name, ...scoreCurve(cases, isLowerEvent)! }));
  const unclear = data.filter((row, i) => readNumber(row[columns.score]) !== null && outcomes[i] === null).length;
  return {
    curves,
    notes: [
      ...describeCurves(curves, isLowerEvent),
      ...groups.filter((item) => !hasBothResults(item)).map(({ name }) => `${name ? `${name} has` : 'The rows without a model name have'} no curve: ${name ? 'it needs' : 'they need'} patients with and without the event`),
      ...describeUnusedValues(data, { values: [columns.score], names: [] }),
      unclear > 0 ? describeLeftOut(unclear, ['row', 'rows'], `a clear result in "${columns.outcome}"`) : '',
    ],
  };
}

function explainNoInterval({ auc, points }: NamedCurve): string {
  if (auc === 0 || auc === 1) return 'the scores of the two results do not overlap';
  // One score for all patients gives a curve with only its two ends.
  return points.length === 2 ? 'all scores are equal' : 'it needs two patients with each result';
}

const subject = (name: string) => name || 'The curve';

function describeCurves(curves: NamedCurve[], isLowerEvent: boolean): string[] {
  // Without an interval, only a complete separation in the wrong direction is clear.
  const turned = curves.filter(({ auc, interval }) => (interval ? interval[1] < 0.5 : auc === 0)).map(({ name }) => (name ? `${name}: the` : 'The'));
  return [
    curves.some(({ interval }) => interval) ? '95% CI: method of DeLong' : '',
    isLowerEvent ? 'Lower scores count as the event' : '',
    ...turned.map((start) => `${start} AUC is below 0.5, so check whether ${isLowerEvent ? 'higher' : 'lower'} scores mean the event`),
    ...curves
      .filter(({ interval }) => !interval)
      .map((curve) => `${subject(curve.name)} has no confidence interval: ${explainNoInterval(curve)}`),
  ];
}

/** The name of a curve with its area, such as "Model A (AUC = 0.89, 95% CI 0.70–1.00)". */
export function labelCurve({ name, auc, interval }: NamedCurve): string {
  const range = interval ? `, 95% CI ${interval.map((limit) => limit.toFixed(2)).join('–')}` : '';
  const area = `AUC = ${auc.toFixed(2)}${range}`;
  return name ? `${name} (${area})` : area;
}
