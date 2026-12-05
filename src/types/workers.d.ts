// Minimal ambient Cloudflare Workers typings for the D1 binding.
// The repo does not ship @cloudflare/workers-types; these interfaces cover the
// surface JxShoes uses (src/lib/d1.ts). If the real package is added later,
// delete this file to avoid duplicate global declarations.

interface D1Meta {
  duration?: number;
  rows_read?: number;
  rows_written?: number;
  changes?: number;
  last_row_id?: number;
  [key: string]: unknown;
}

interface D1Result<T = Record<string, unknown>> {
  results?: T[];
  success: boolean;
  meta?: D1Meta;
}

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  raw<T = unknown[]>(): Promise<T[]>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
  exec(query: string): Promise<{ count: number; duration: number }>;
}

// Workers AI binding (wrangler.jsonc → "ai": {"binding": "AI"}).
// Only the response shape JxShoes consumes is typed; full SDK types can replace
// this if @cloudflare/workers-types is ever adopted.
interface WorkersAiUsage {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
}

interface WorkersAiTextResponse {
  response?: string;
  usage?: WorkersAiUsage;
  [key: string]: unknown;
}

interface WorkersAi {
  run(model: string, input: Record<string, unknown>): Promise<WorkersAiTextResponse>;
}
