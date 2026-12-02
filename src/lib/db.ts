import { createClient, type Client } from "@libsql/client";
import { getDatabaseUrl } from "./env";
import { SCHEMA_STATEMENTS } from "./schema";

let clientInstance: Client | null = null;
let schemaReadyPromise: Promise<void> | null = null;
let configuredUrl: string | null = null;
let configuredAuthToken: string | undefined;

function readDatabaseAuthToken(): string | undefined {
  const token = process.env.DATABASE_AUTH_TOKEN?.trim();
  return token ? token : undefined;
}

export function getDbClient(): Client {
  const url = getDatabaseUrl();
  const authToken = readDatabaseAuthToken();
  if (
    !clientInstance ||
    configuredUrl !== url ||
    configuredAuthToken !== authToken
  ) {
    if (clientInstance) {
      clientInstance.close();
    }
    clientInstance = createClient({
      url,
      timeout: 5000,
      ...(authToken ? { authToken } : {}),
    });
    configuredUrl = url;
    configuredAuthToken = authToken;
    schemaReadyPromise = null;
  }
  return clientInstance;
}

export async function ensureDb(): Promise<Client> {
  const client = getDbClient();
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      for (const sql of SCHEMA_STATEMENTS) {
        await client.execute(sql);
      }
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
  return client;
}
