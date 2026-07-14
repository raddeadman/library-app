import type { app as App } from '../../src/elysia/app';

export async function loginAs(
  app: typeof App,
  username: string,
  password: string,
) {
  const res = await app.handle(
    new Request('http://localhost/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    }),
  );
  const setCookie = res.headers.get('set-cookie');
  if (res.status !== 200 || !setCookie) {
    throw new Error(
      `login as "${username}" failed: ${res.status} ${await res.text()}`,
    );
  }
  return { cookie: setCookie.split(';')[0], status: res.status };
}

export async function readJson<T = unknown>(res: Response): Promise<T> {
  return (await res.json()) as T;
}

export function jsonRequest(
  url: string,
  opts: { method?: string; cookie?: string; body?: unknown } = {},
) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (opts.cookie) headers.Cookie = opts.cookie;
  return new Request(`http://localhost${url}`, {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
}
