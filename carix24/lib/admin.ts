import "server-only";
import { z } from "zod";
import { ok } from "./api";
export const listQuery = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20), q: z.string().trim().max(100).optional(), status: z.string().max(30).optional(), role: z.string().max(30).optional() });
export type ListQuery = z.infer<typeof listQuery>;
export const parseQuery = (req: Request) => listQuery.parse(Object.fromEntries(new URL(req.url).searchParams));
export const like = (q: string) => `%${q.replace(/[\\%_]/g, (m) => "\\" + m)}%`;
export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
export const uuid = z.string().uuid("Invalid id");
export const pageOk = (rows: unknown[], total: number, q: ListQuery) => ok(rows, "OK", { page: q.page, pageSize: q.pageSize, total });
export interface Actor { id: string; role: string; permissions: string[] }
export interface Ctx { actor: Actor; ip?: string }
/** postgres-js returns an array; PGlite returns { rows }. */
export const rowsOf = <T,>(r: unknown): T[] => (Array.isArray(r) ? (r as T[]) : ((r as { rows: T[] }).rows ?? []));
