/**
 * Minimal database abstraction shared by the production Postgres driver (`pg`) and the
 * embedded PGlite engine (real Postgres compiled to WASM) used in tests and local dev.
 * Repositories depend only on `Queryable`, so they run unchanged inside or outside a transaction.
 */
export interface Queryable {
  /** Runs a single parameterised statement and returns its rows. */
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  /** Runs one or more statements without parameters (DDL / migrations). */
  exec(sql: string): Promise<void>;
}

export interface Database extends Queryable {
  /** Runs `fn` in a transaction; commits on success, rolls back if it throws. */
  transaction<T>(fn: (tx: Queryable) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}
