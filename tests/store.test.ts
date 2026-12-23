import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useStore } from '../src/store.ts';

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  useStore.setState({ index: undefined, books: {} });
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

const load = async () => {
  await useStore.getState().loadIndex();
  return useStore.getState().index?.status;
};

test('an HTML answer with status 200 is a load failure', async () => {
  fetchMock.mockResolvedValue(
    new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } }),
  );
  expect(await load()).toBe('error');
});

test('can be retried after a failure, then loads only once', async () => {
  fetchMock.mockRejectedValueOnce(new TypeError('offline'));
  fetchMock.mockResolvedValueOnce(Response.json({}));
  expect(await load()).toBe('error');
  expect(await load()).toBe('ready');
  expect(await load()).toBe('ready');
  expect(fetchMock).toHaveBeenCalledTimes(2);
});
