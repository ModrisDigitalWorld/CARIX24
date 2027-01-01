import { createApi, fetchBaseQuery, BaseQueryFn } from "@reduxjs/toolkit/query/react";
import type { RootState } from "./index";
import { logout } from "./authSlice";

const raw = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/v1/admin",
  prepareHeaders: (h, { getState }) => {
    const t = (getState() as RootState).auth.token;
    if (t) h.set("Authorization", `Bearer ${t}`);
    return h;
  }
});
const baseQuery: BaseQueryFn = async (args, api, extra) => {
  const res = await raw(args, api, extra);
  if (res.error?.status === 401) api.dispatch(logout());
  return res;
};

export interface ListResponse { success: boolean; message: string; data: Record<string, any>[]; meta: { page: number; pageSize: number; total: number } }

export const api = createApi({
  reducerPath: "api", baseQuery, tagTypes: ["Resource", "Stats"],
  endpoints: (b) => ({
    login: b.mutation<any, { email: string; password: string }>({ query: (body) => ({ url: "/auth/login", method: "POST", body }) }),
    stats: b.query<any, void>({ query: () => "/dashboard/stats", providesTags: ["Stats"] }),
    vehicle: b.query<any, string>({ query: (id) => `/vehicles/${id}`, providesTags: [{ type: "Resource", id: "/vehicles" }] }),
    detail: b.query<any, { endpoint: string; id: string }>({ query: ({ endpoint, id }) => `${endpoint}/${id}`, providesTags: (_r, _e, a) => [{ type: "Resource", id: a.endpoint }] }),
    reports: b.query<any, number>({ query: (days) => `/reports?days=${days}` }),
    list: b.query<ListResponse, { endpoint: string; params: Record<string, string | number> }>({
      query: ({ endpoint, params }) => ({ url: endpoint, params }),
      providesTags: (_r, _e, a) => [{ type: "Resource", id: a.endpoint }]
    }),
    save: b.mutation<any, { endpoint: string; id?: string; method: "POST" | "PATCH" | "DELETE"; body?: unknown }>({
      query: ({ endpoint, id, method, body }) => ({ url: id ? `${endpoint}/${id}` : endpoint, method, body }),
      invalidatesTags: (_r, _e, a) => [{ type: "Resource", id: a.endpoint }, ...(a.endpoint === "/inspections" ? [{ type: "Resource" as const, id: "/vehicles" }] : []), "Stats"]
    })
  })
});
export const { useLoginMutation, useStatsQuery, useListQuery, useSaveMutation, useVehicleQuery, useDetailQuery, useReportsQuery } = api;
