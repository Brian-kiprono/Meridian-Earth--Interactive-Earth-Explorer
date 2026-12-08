interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const responseCache = new Map<string, CacheEntry<unknown>>();
const inflightRequests = new Map<string, Promise<unknown>>();

export interface FetchOptions {
  ttlMs?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  retries?: number;
  headers?: Record<string, string>;
}

export async function fetchJsonWithCache<T>(
  url: string,
  options: FetchOptions = {}
): Promise<T> {
  const {
    ttlMs = 60_000,
    timeoutMs = 10_000,
    signal,
    retries = 1,
    headers = {},
  } = options;

  const now = Date.now();
  const cached = responseCache.get(url);
  if (cached && cached.expiresAt > now) {
    return cached.value as T;
  }

  // Deduplicate identical concurrent requests unless caller supplied a custom signal
  if (!signal) {
    const inflight = inflightRequests.get(url);
    if (inflight) {
      return inflight as Promise<T>;
    }
  }

  const execute = async (): Promise<T> => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      const onAbort = () => controller.abort();
      if (signal) {
        if (signal.aborted) {
          clearTimeout(timeoutId);
          throw new DOMException('Aborted', 'AbortError');
        }
        signal.addEventListener('abort', onAbort, { once: true });
      }

      try {
        const res = await fetch(url, {
          headers: {
            Accept: 'application/json',
            ...headers,
          },
          signal: controller.signal,
        });

        clearTimeout(timeoutId);
        signal?.removeEventListener('abort', onAbort);

        if (res.status === 429) {
          throw new Error('Provider rate limit reached. Please wait a moment and try again.');
        }

        if (!res.ok) {
          throw new Error(`HTTP ${res.status} from data provider`);
        }

        const data = (await res.json()) as T;
        if (ttlMs > 0) {
          responseCache.set(url, {
            value: data,
            expiresAt: Date.now() + ttlMs,
          });
        }
        return data;
      } catch (err) {
        clearTimeout(timeoutId);
        signal?.removeEventListener('abort', onAbort);
        lastError = err;

        if (err instanceof DOMException && err.name === 'AbortError') {
          throw err;
        }
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
        }
      }
    }

    throw lastError instanceof Error ? lastError : new Error('Network request failed');
  };

  if (signal) {
    return execute();
  }

  const promise = execute().finally(() => {
    inflightRequests.delete(url);
  });
  inflightRequests.set(url, promise);
  return promise;
}

export function clearNetworkCache(): void {
  responseCache.clear();
}
