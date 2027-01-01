import { createSlice, PayloadAction } from "@reduxjs/toolkit";
export interface AdminUser { id: string; name: string; email: string; role: string; permissions: string[] }
interface AuthState { token: string | null; user: AdminUser | null }
const saved = sessionStorage.getItem("carix24_admin");
const initial: AuthState = saved ? JSON.parse(saved) : { token: null, user: null };
const slice = createSlice({
  name: "auth", initialState: initial,
  reducers: {
    setCredentials(_s, a: PayloadAction<AuthState>) { sessionStorage.setItem("carix24_admin", JSON.stringify(a.payload)); return a.payload; },
    logout() { sessionStorage.removeItem("carix24_admin"); return { token: null, user: null }; }
  }
});
export const { setCredentials, logout } = slice.actions;
export default slice.reducer;
