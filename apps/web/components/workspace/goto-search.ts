export interface Destination {
  name: string;
  /** What kind of thing it is, such as "Row 12" or "Tool". */
  detail: string;
  go: () => void;
}

/** The pages of the app. */
export const PAGES = [
  { name: 'All figures', address: '/dashboard' },
  { name: 'Templates', address: '/templates' },
  { name: 'Composer', address: '/composer' },
  { name: 'Upload data', address: '/upload' },
];

const MAX_RESULTS = 8;

/** The destinations that fit the search. Names that start with the text come first. */
export function findDestinations(destinations: Destination[], search: string): Destination[] {
  const text = search.trim().toLowerCase();
  if (!text) return destinations.slice(0, MAX_RESULTS);
  const matches = destinations.filter(({ name, detail }) => `${name} ${detail}`.toLowerCase().includes(text));
  const startsWithText = ({ name }: Destination) => name.toLowerCase().startsWith(text);
  return [...matches.filter(startsWithText), ...matches.filter((match) => !startsWithText(match))].slice(0, MAX_RESULTS);
}
