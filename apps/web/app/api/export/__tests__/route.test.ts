// @vitest-environment node
import { expect, it } from 'vitest';
import { POST } from '../route';

const post = (body: unknown) =>
  POST(new Request('http://localhost/api/export', { method: 'POST', body: JSON.stringify(body) }));

it('does not add the file ending twice and removes characters that could break the header', async () => {
  const res = await post({ svg: '<svg/>', format: 'svg', fileName: 'my "fig"\r\nX: 1.svg' });
  expect(res.headers.get('Content-Disposition')).toBe('attachment; filename="my _fig_X_ 1.svg"');
});

it.each([
  ['no svg', { format: 'svg' }],
  ['an unknown format', { svg: '<svg/>', format: 'gif' }],
  ['an impossible resolution', { svg: '<svg/>', format: 'png', dpi: 1_000_000 }],
])('answers 400 for %s', async (_case, body) => {
  expect((await post(body)).status).toBe(400);
});
