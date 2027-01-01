// import { useForm } from "react-hook-form";
// import { zodResolver } from "@hookform/resolvers/zod";
// import { z } from "zod";
// import { useDispatch } from "react-redux";
// import { useNavigate } from "react-router-dom";
// import toast from "react-hot-toast";
// import { useLoginMutation } from "../store/api";
// import { setCredentials } from "../store/authSlice";

// const schema = z.object({ email: z.string().email("Enter a valid email"), password: z.string().min(8, "Minimum 8 characters") });
// type Form = z.infer<typeof schema>;

// export default function Login() {
//   const { register, handleSubmit, formState: { errors } } = useForm<Form>({ resolver: zodResolver(schema) });
//   const [login, { isLoading }] = useLoginMutation();
//   const dispatch = useDispatch();
//   const nav = useNavigate();
//   const submit = handleSubmit(async (v) => {
//     try {
//       const res = await login(v).unwrap();
//       dispatch(setCredentials({ token: res.data.token, user: res.data.user }));
//       nav("/");
//     } catch (e: any) { toast.error(e?.data?.message ?? "Login failed"); }
//   });
//   return (
//     <div className="flex min-h-screen items-center justify-center p-4">
//       <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-8 shadow">
//         <h1 className="text-2xl font-bold">Carix24 Admin</h1>
//         <p className="text-sm text-slate-500">Authorized staff only.</p>
//         <div><input type="email" placeholder="Email" {...register("email")} className="w-full rounded-lg border px-3 py-2" /><p className="text-xs text-red-600">{errors.email?.message}</p></div>
//         <div><input type="password" placeholder="Password" {...register("password")} className="w-full rounded-lg border px-3 py-2" /><p className="text-xs text-red-600">{errors.password?.message}</p></div>
//         <button disabled={isLoading} className="w-full rounded-lg bg-brand py-2 font-semibold text-white hover:bg-brand-dark disabled:opacity-60">{isLoading ? "Signing in…" : "Sign in"}</button>
//       </form>
//     </div>
//   );
// }


import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Eye, EyeOff, Lock, Mail, ShieldCheck, Loader2, ArrowRight } from "lucide-react";
import { useLoginMutation } from "../store/api";
import { setCredentials } from "../store/authSlice";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type Form = z.infer<typeof schema>;

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(schema),
  });

  const [login, { isLoading }] = useLoginMutation();
  const dispatch = useDispatch();
  const nav = useNavigate();

  const submit = handleSubmit(async (v) => {
    try {
      const res = await login(v).unwrap();
      dispatch(setCredentials({ token: res.data.token, user: res.data.user }));
      toast.success("Welcome back");
      nav("/");
    } catch (e: any) {
      toast.error(e?.data?.message ?? "Invalid credentials. Please try again.");
    }
  });

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      {/* Subtle decorative background pattern */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:24px_24px] opacity-40" />

      <div className="relative w-full max-w-md">
        {/* Card Container */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 p-8 shadow-xl shadow-slate-200/50 backdrop-blur-sm sm:p-10">
          {/* Header & Brand Identity */}
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand/10 text-brand ring-1 ring-brand/20">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Carix24 Admin
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Sign in to access the administration portal
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={submit} className="space-y-5" noValidate>
            {/* Email Field */}
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Work Email
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@carix24.com"
                  {...register("email")}
                  className={`block w-full rounded-xl border bg-slate-50/50 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder-slate-400 transition-all duration-150 focus:bg-white focus:outline-none focus:ring-4 ${
                    errors.email
                      ? "border-red-300 focus:border-red-500 focus:ring-red-500/15"
                      : "border-slate-200 focus:border-brand focus:ring-brand/15"
                  }`}
                />
              </div>
              {errors.email && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-slate-700"
                >
                  Password
                </label>
              </div>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  {...register("password")}
                  className={`block w-full rounded-xl border bg-slate-50/50 py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder-slate-400 transition-all duration-150 focus:bg-white focus:outline-none focus:ring-4 ${
                    errors.password
                      ? "border-red-300 focus:border-red-500 focus:ring-red-500/15"
                      : "border-slate-200 focus:border-brand focus:ring-brand/15"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 transition-colors hover:text-slate-600 focus:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="group relative flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-brand-dark focus:outline-none focus:ring-4 focus:ring-brand/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Authenticating…</span>
                </>
              ) : (
                <>
                  <span>Sign in</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Security Footer */}
        <p className="mt-6 text-center text-xs text-slate-400">
          Authorized personnel only. All login attempts are monitored and logged.
        </p>
      </div>
    </div>
  );
}