// Rotating API-key pool for the AI providers.
//
// Keys are read from comma-separated env vars (GROQ_API_KEYS / GEMINI_API_KEYS)
// and handed out round-robin so every key is used before any key is reused.
// A key that fails with a transient error (rate limit, auth, 5xx) is put on an
// exponential cooldown and skipped until another key has been tried instead.

export type Provider = "groq" | "gemini";

export class AiHttpError extends Error {
  readonly provider: Provider;
  readonly status: number;
  readonly body: string;

  constructor(provider: Provider, status: number, body: string) {
    super(
      `${provider} request failed (HTTP ${status})${body ? `: ${body.slice(0, 300)}` : ""}`
    );
    this.name = "AiHttpError";
    this.provider = provider;
    this.status = status;
    this.body = body;
  }
}

interface KeyState {
  key: string;
  cooldownUntil: number;
  uses: number;
  failures: number;
}

interface Pool {
  states: KeyState[];
  cursor: number;
}

const pools: Partial<Record<Provider, Pool>> = {};

const COOLDOWN_BASE_MS = 60_000;
const COOLDOWN_MAX_MS = 10 * 60_000;

function readKeys(provider: Provider): string[] {
  const multi =
    provider === "groq" ? process.env.GROQ_API_KEYS : process.env.GEMINI_API_KEYS;
  const single =
    provider === "groq" ? process.env.GROQ_API_KEY : process.env.GEMINI_API_KEY;
  const raw = (multi && multi.trim() ? multi : single) ?? "";
  const keys = raw
    .split(/[\s,]+/)
    .map((key) => key.trim())
    .filter(Boolean);
  return Array.from(new Set(keys));
}

function getPool(provider: Provider): Pool {
  let pool = pools[provider];
  if (!pool) {
    pool = {
      states: readKeys(provider).map((key) => ({
        key,
        cooldownUntil: 0,
        uses: 0,
        failures: 0,
      })),
      cursor: 0,
    };
    pools[provider] = pool;
  }
  return pool;
}

export function providerKeyCount(provider: Provider): number {
  return getPool(provider).states.length;
}

// 400 = malformed request, 404 = unknown model, 422 = rejected payload.
// Another key would fail identically, so surface the error immediately.
function isNonRetryable(status: number): boolean {
  return status === 400 || status === 404 || status === 422;
}

export async function withKeyRotation<T>(
  provider: Provider,
  fn: (apiKey: string) => Promise<T>
): Promise<T> {
  const pool = getPool(provider);
  const { states } = pool;
  if (states.length === 0) {
    throw new Error(`No ${provider} API keys are configured.`);
  }

  let ignoreCooldowns = false;
  let lastError: unknown = null;

  for (let pass = 0; pass < 2; pass += 1) {
    const now = Date.now();
    for (let offset = 0; offset < states.length; offset += 1) {
      const index = (pool.cursor + offset) % states.length;
      const state = states[index];
      if (!ignoreCooldowns && state.cooldownUntil > now) continue;

      try {
        const result = await fn(state.key);
        state.uses += 1;
        state.cooldownUntil = 0;
        state.failures = 0;
        pool.cursor = (index + 1) % states.length;
        return result;
      } catch (err) {
        lastError = err;
        if (err instanceof AiHttpError && isNonRetryable(err.status)) {
          pool.cursor = (index + 1) % states.length;
          throw err;
        }
        state.failures += 1;
        state.cooldownUntil =
          Date.now() +
          Math.min(COOLDOWN_MAX_MS, COOLDOWN_BASE_MS * 2 ** (state.failures - 1));
        pool.cursor = (index + 1) % states.length;
      }
    }
    // Every key is cooling down — clear the cooldowns and try once more.
    ignoreCooldowns = true;
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(`${provider} request failed.`);
}

export async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
