import type { ChartRecord, TableContent } from '@/lib/figures/types';
import type { Paper } from '@/lib/papers/paper';

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

/** A small stand-in for the server, with the account of Ann. It lives longer than one browser, and keeps the later change like the real one. */
export function createAccountServer() {
  const state = {
    /** Who is signed in. */
    user: 'ann' as string | null,
    /** The answer to every upload. */
    saveStatus: 200,
    figures: new Map<string, ChartRecord>(),
    papers: new Map<string, Paper>(),
    tables: new Map<string, TableContent>(),
    /** Everything that was asked, for example "POST /api/figures". */
    requests: [] as string[],
  };

  function store<Item extends { id: string; updatedAt: string }>(list: Map<string, Item>, item: Item): Item {
    const stored = list.get(item.id);
    if (!stored || stored.updatedAt < item.updatedAt) list.set(item.id, item);
    return list.get(item.id)!;
  }

  function save(kind: 'figure' | 'paper', { table, ...item }: { table?: TableContent }): Response {
    if (state.saveStatus !== 200) return answer({}, state.saveStatus);
    if (kind === 'paper') return answer({ paper: store(state.papers, item as Paper), persisted: true });
    // The browser does not send this time, and the real server adds it.
    const figure = { createdAt: '2026-01-01T00:00:00.000Z', ...item } as ChartRecord;
    if (table) state.tables.set(figure.tableId, table);
    if (!state.tables.has(figure.tableId)) return answer({}, 424);
    return answer({ figure: store(state.figures, figure), persisted: true });
  }

  async function respond(url: string, options: RequestInit = {}): Promise<Response> {
    const method = options.method ?? 'GET';
    state.requests.push(`${method} ${url}`);
    if (url === '/api/auth/session') return answer(state.user && { user: { id: state.user } });
    const [, , many, id] = url.split('/');
    const kind = many === 'papers' ? 'paper' : 'figure';
    if (method === 'POST') return save(kind, JSON.parse(options.body as string));
    const list = state[many as 'figures' | 'papers' | 'tables'] as Map<string, unknown>;
    if (!id) return answer({ [many]: state.user === 'ann' ? [...list.values()] : [], userId: state.user });
    if (!state.user) return answer({}, 401);
    if (state.user !== 'ann' || !list.has(id)) return answer({}, 404);
    if (many === 'tables') return answer(list.get(id));
    if (method === 'DELETE') list.delete(id);
    return answer({ [kind]: list.get(id) });
  }

  return Object.assign(state, { respond });
}

export type AccountServer = ReturnType<typeof createAccountServer>;
