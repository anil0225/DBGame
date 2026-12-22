declare module 'sql.js' {
  export interface SqlQueryResult {
    columns: string[];
    values: (string | number | Uint8Array | null)[][];
  }

  export interface SqlDatabase {
    run(sql: string, params?: unknown[]): SqlDatabase;
    exec(sql: string): SqlQueryResult[];
    close(): void;
  }

  export interface SqlJsStatic {
    Database: new (data?: ArrayLike<number> | Buffer | null) => SqlDatabase;
  }

  export default function initSqlJs(config?: {
    locateFile?: (file: string) => string;
  }): Promise<SqlJsStatic>;
}

declare module 'sql.js/dist/sql-wasm.wasm?url' {
  const url: string;
  export default url;
}
