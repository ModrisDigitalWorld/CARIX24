import { Navigate, Route, Routes } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "./store";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import CmsEditor from "./pages/CmsEditor";
import RoleEditor from "./pages/RoleEditor";
import Reports from "./pages/Reports";
import TicketThread from "./pages/TicketThread";
import VehicleReview from "./pages/VehicleReview";
import ResourcePage from "./components/ResourcePage";
import { resources } from "./config/resources";

function Protected({ children }: { children: JSX.Element }) {
  const token = useSelector((s: RootState) => s.auth.token);
  return token ? children : <Navigate to="/login" replace />;
}
function Guard({ permission, children }: { permission: string; children: JSX.Element }) {
  const user = useSelector((s: RootState) => s.auth.user);
  const ok = user?.role === "super_admin" || user?.permissions.includes(permission);
  return ok ? children : <p className="rounded-xl bg-white p-6">You do not have permission to view this page.</p>;
}
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Dashboard />} />
        <Route path="tickets/:id" element={<Guard permission="support.manage"><TicketThread endpoint="/tickets" /></Guard>} />
        <Route path="complaints/:id" element={<Guard permission="support.manage"><TicketThread endpoint="/complaints" /></Guard>} />
        <Route path="cms/:id" element={<Guard permission="cms.manage"><CmsEditor /></Guard>} />
        <Route path="roles/:id" element={<Guard permission="roles.manage"><RoleEditor /></Guard>} />
        <Route path="reports" element={<Guard permission="reports.read"><Reports /></Guard>} />
        <Route path="vehicles/:id" element={<Guard permission="vehicles.read"><VehicleReview /></Guard>} />
        {resources.map((r) => <Route key={r.path} path={r.path} element={<Guard permission={r.permission}><ResourcePage key={r.path} r={r} /></Guard>} />)}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
