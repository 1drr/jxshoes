/**
 * D1-compatible test harness — real SQLite via better-sqlite3, wrapped in
 * the D1Database API surface the repositories use (prepare/bind/first/
 * all/run/batch with the documented transaction semantics).
 *
 * batch(): statements execute in order inside one transaction; a failing
 * statement rolls back everything (mirrors D1 — verified semantics).
 * Statements with RETURNING are detected (better-sqlite3 `reader`) and
 * executed with .all() so results flow back like D1.
 */
import Database from "better-sqlite3";
import { readFileSync } from "node:fs";
import { join } from "node:path";

interface MockRow {
  [key: string]: unknown;
}

interface D1ResultLike {
  results: MockRow[];
  meta: { changes: number; last_row_id: number };
}

/**
 * D1 accepts numbered parameters (?1..?N, one value per index, reusable);
 * better-sqlite3 does not. The mock rewrites ?N to anonymous `?` and
 * expands binds per occurrence — semantics-preserving.
 */
function rewriteNumbered(sql: string): { sql: string; order: number[] } {
  const order: number[] = [];
  const rewritten = sql.replace(/\?(\d+)/g, (_m: string, n: string) => {
    order.push(Number(n));
    return "?";
  });
  return { sql: rewritten, order };
}

class MockPreparedStatement {
  constructor(
    private readonly db: Database.Database,
    private readonly sql: string,
    private readonly params: unknown[] = [],
  ) {}

  bind(...values: unknown[]): MockPreparedStatement {
    return new MockPreparedStatement(this.db, this.sql, values);
  }

  private compile(): { stmt: Database.Statement; args: unknown[] } {
    const { sql, order } = rewriteNumbered(this.sql);
    const args = order.length ? order.map((n) => this.params[n - 1]) : this.params;
    return { stmt: this.db.prepare(sql), args };
  }

  async first<T = MockRow>(): Promise<T | null> {
    const { stmt, args } = this.compile();
    const row = stmt.get(...(args as never[])) as T | undefined;
    return row ?? null;
  }

  async all<T = MockRow>(): Promise<{ results: T[]; meta: D1ResultLike["meta"] }> {
    const { stmt, args } = this.compile();
    const rows = stmt.all(...(args as never[])) as T[];
    return { results: rows, meta: { changes: rows.length, last_row_id: 0 } };
  }

  async run(): Promise<D1ResultLike> {
    const { stmt, args } = this.compile();
    const info = stmt.run(...(args as never[]));
    return { results: [], meta: { changes: info.changes, last_row_id: Number(info.lastInsertRowid) } };
  }

  /** Internal: execute for batch (reader statements return rows). */
  executeForBatch(): D1ResultLike {
    const { stmt, args } = this.compile();
    if (stmt.reader) {
      const rows = stmt.all(...(args as never[])) as MockRow[];
      return { results: rows, meta: { changes: rows.length, last_row_id: 0 } };
    }
    const info = stmt.run(...(args as never[]));
    return { results: [], meta: { changes: info.changes, last_row_id: Number(info.lastInsertRowid) } };
  }
}

export class MockD1 {
  private readonly db: Database.Database;

  constructor() {
    this.db = new Database(":memory:");
    this.db.pragma("journal_mode = WAL");
    this.db.pragma("foreign_keys = ON");
  }

  prepare(sql: string): MockPreparedStatement {
    return new MockPreparedStatement(this.db, sql);
  }

  async batch(statements: MockPreparedStatement[]): Promise<D1ResultLike[]> {
    if (!statements.length) return [];
    const run = this.db.transaction((): D1ResultLike[] => {
      const results: D1ResultLike[] = [];
      for (const stmt of statements) {
        // Statement failures abort the transaction and rethrow — the
        // caller maps them exactly like a failed D1 batch.
        results.push(stmt.executeForBatch());
      }
      return results;
    });
    return run();
  }

  exec(sql: string): void {
    this.db.exec(sql);
  }

  /** Apply the repo's numbered migrations in order. */
  applyMigrations(dir = join(process.cwd(), "d1", "migrations")): void {
    const files = ["0001_init.sql", "0002_vault.sql", "0003_g2_core.sql", "0004_g2_guards.sql"];
    for (const file of files) {
      this.exec(readFileSync(join(dir, file), "utf8"));
    }
  }

  close(): void {
    this.db.close();
  }

  /** Test helper: direct row inspection. */
  raw<T = MockRow>(sql: string, ...params: unknown[]): T[] {
    return this.db.prepare(sql).all(...(params as never[])) as T[];
  }
}

/** Build a migrated in-memory D1 for a test. */
export function testD1(): MockD1 {
  const db = new MockD1();
  db.applyMigrations();
  return db;
}

/** Cast helper — the mock satisfies the D1Database surface the repos use. */
export function asD1(db: MockD1): import("@cloudflare/workers-types").D1Database {
  return db as unknown as import("@cloudflare/workers-types").D1Database;
}
