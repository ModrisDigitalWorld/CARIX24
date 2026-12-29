// import "server-only";
// import postgres from "postgres";
// import { drizzle } from "drizzle-orm/postgres-js";
// import * as schema from "@/db/schema";
// if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
// const client = postgres(process.env.DATABASE_URL, { max: 10, prepare: false });
// export const db = drizzle(client, { schema });



import "server-only";
import postgres, { type Sql } from "postgres";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";

type Db = PostgresJsDatabase<typeof schema>;

let _client: Sql | undefined;
let _db: Db | undefined;

function getDb(): Db {
  if (_db) return _db;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  _client = postgres(url, { max: 10, prepare: false });
  _db = drizzle(_client, { schema });
  return _db;
}

export const db: Db = new Proxy({} as Db, {
  get(_target, prop, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});