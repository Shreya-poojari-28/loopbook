/**
 * Answers the app's API calls inside the browser. `routes` maps "METHOD /path" to a
 * function returning `{ status, data, meta }` (or just `data` for a 200). Anything else, and any
 * other outside request, is blocked so a test can't reach a real server by accident.
 * Returns the list of requests the app sent, with their JSON bodies (forms stay as text).
 */
export async function fakeApi(page, routes) {
  const sent = [];
  await page.route(
    (url) => url.hostname !== 'localhost',
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.hostname !== 'api.e2e.test') return route.abort();
      const path = url.pathname.replace('/api/v1', '');
      const key = `${request.method()} ${path}`;
      const raw = request.postData();
      const isJson = request.headers()['content-type']?.includes('json');
      const body = raw && isJson ? JSON.parse(raw) : raw;
      sent.push({ key, body });
      const handler = routes[key];
      if (!handler) {
        return route.fulfill({
          status: 404,
          json: { success: false, error: { code: 'NOT_FOUND', message: `No fake for ${key}` } },
        });
      }
      const result = await handler({ body, url });
      const { status = 200, data, meta } = result && 'data' in result ? result : { data: result };
      return route.fulfill({
        status,
        json: status < 400 ? { success: true, data, meta } : { success: false, error: data },
      });
    },
  );
  return sent;
}
