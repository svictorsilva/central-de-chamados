import "server-only";
import mysql from "mysql2/promise";
import { configDoBanco } from "./config-banco";

const globalParaPool = globalThis as unknown as { pool?: mysql.Pool };

/** Pool criado só no primeiro uso, para o build não exigir a conexão com o banco. */
export function db(): mysql.Pool {
  globalParaPool.pool ??= mysql.createPool({ ...configDoBanco(), connectionLimit: 5 });
  return globalParaPool.pool;
}
