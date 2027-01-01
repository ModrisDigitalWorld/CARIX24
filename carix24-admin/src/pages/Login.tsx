import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useLoginMutation } from "../store/api";
import { setCredentials } from "../store/authSlice";

const schema = z.object({ email: z.string().email("Enter a valid email"), password: z.string().min(8, "Minimum 8 characters") });
type Form = z.infer<typeof schema>;

export default function Login() {
  const { register, handleSubmit, formState: { errors } } = useForm<Form>({ resolver: zodResolver(schema) });
  const [login, { isLoading }] = useLoginMutation();
  const dispatch = useDispatch();
  const nav = useNavigate();
  const submit = handleSubmit(async (v) => {
    try {
      const res = await login(v).unwrap();
      dispatch(setCredentials({ token: res.data.token, user: res.data.user }));
      nav("/");
    } catch (e: any) { toast.error(e?.data?.message ?? "Login failed"); }
  });
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-8 shadow">
        <h1 className="text-2xl font-bold">Carix24 Admin</h1>
        <p className="text-sm text-slate-500">Authorized staff only.</p>
        <div><input type="email" placeholder="Email" {...register("email")} className="w-full rounded-lg border px-3 py-2" /><p className="text-xs text-red-600">{errors.email?.message}</p></div>
        <div><input type="password" placeholder="Password" {...register("password")} className="w-full rounded-lg border px-3 py-2" /><p className="text-xs text-red-600">{errors.password?.message}</p></div>
        <button disabled={isLoading} className="w-full rounded-lg bg-brand py-2 font-semibold text-white hover:bg-brand-dark disabled:opacity-60">{isLoading ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );
}
