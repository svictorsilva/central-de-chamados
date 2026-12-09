import type { PoolOptions } from "mysql2/promise";

export function configDoBanco(url = process.env.DATABASE_URL): PoolOptions {
  if (!url) throw new Error("Defina DATABASE_URL no arquivo .env.local");
  const usarSsl = process.env.DATABASE_SSL === "true";

  return {
    uri: url,
    timezone: "Z",
    ssl: usarSsl ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined,
    allowPublicKeyRetrieval: !usarSsl,
  };
}
