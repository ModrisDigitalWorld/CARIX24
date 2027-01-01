import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, LogOut, Menu, X, Car } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../store/authSlice";
import type { RootState } from "../store";
import { resources } from "../config/resources";

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { user } = useSelector((s: RootState) => s.auth);
  const dispatch = useDispatch();
  const nav = useNavigate();
  const can = (p: string) => user?.role === "super_admin" || user?.permissions.includes(p);
  const link = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-brand text-white" : "text-slate-300 hover:bg-slate-800"}`;
  return (
    <div className="min-h-screen lg:flex">
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 overflow-y-auto bg-slate-900 p-4 transition-transform lg:static lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-6 flex items-center justify-between text-white">
          <span className="flex items-center gap-2 text-xl font-bold"><Car className="text-green-400" /> Carix24 Admin</span>
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X /></button>
        </div>
        <nav className="space-y-1" onClick={() => setOpen(false)}>
          <NavLink to="/" end className={link}><LayoutDashboard size={16} /> Dashboard</NavLink>
          {can("reports.read") && <NavLink to="/reports" className={link}>Reports</NavLink>}
          {resources.filter((r) => can(r.permission)).map((r) => <NavLink key={r.path} to={`/${r.path}`} className={link}>{r.title}</NavLink>)}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-white px-4 py-3">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button>
          <span className="hidden text-sm text-slate-500 lg:block">Managed marketplace operations</span>
          <div className="flex items-center gap-3">
            <div className="text-right text-sm"><div className="font-semibold">{user?.name}</div><div className="text-xs capitalize text-slate-500">{user?.role.replace("_", " ")}</div></div>
            <button onClick={() => { dispatch(logout()); nav("/login"); }} className="rounded-lg border p-2 hover:bg-slate-100" aria-label="Log out"><LogOut size={16} /></button>
          </div>
        </header>
        <main className="p-4 lg:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
