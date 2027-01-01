// import type { Metadata } from "next";
// import Link from "next/link";
// import { markAllReadAction, markReadAction } from "@/app/actions/support";
// import { requireUser } from "@/lib/session";
// import { listNotifications } from "@/modules/notifications/notifications.service";
// export const metadata: Metadata = { title: "Notifications", robots: { index: false } };
// export const dynamic = "force-dynamic";
// export default async function Notifications() {
//   const { user } = await requireUser(); const items = await listNotifications(user.id);
//   return (<div className="mx-auto max-w-3xl px-4 py-8"><div className="mb-4 flex items-center justify-between"><h1 className="text-2xl font-bold">Notifications</h1>{items.some((n) => !n.readAt) && <form action={markAllReadAction}><button className="text-sm font-semibold text-brand-dark underline">Mark all as read</button></form>}</div>
//     {!items.length ? <p className="rounded-2xl border bg-white p-8 text-center text-slate-600">Nothing yet. Updates about your listings, test drives and requests appear here.</p> :
//       <ul className="space-y-2">{items.map((n) => <li key={n.id} className={`rounded-xl border p-4 ${n.readAt ? "bg-white" : "border-brand bg-brand-light/40"}`}><div className="flex items-start justify-between gap-3"><div><b>{n.title}</b><p className="whitespace-pre-line text-sm text-slate-700">{n.body}</p><div className="mt-1 text-xs text-slate-500">{n.createdAt.toLocaleString("en-IN")}{n.link && <> · <Link href={n.link} className="font-semibold text-brand-dark underline">Open</Link></>}</div></div>
//         {!n.readAt && <form action={markReadAction}><input type="hidden" name="id" value={n.id} /><button className="whitespace-nowrap text-xs underline">Mark read</button></form>}</div></li>)}</ul>}</div>);
// }




import type { Metadata } from "next";
import Link from "next/link";
import {
  Bell,
  CheckCheck,
  Check,
  ArrowUpRight,
  Clock,
} from "lucide-react";
import { markAllReadAction, markReadAction } from "@/app/actions/support";
import { requireUser } from "@/lib/session";
import { listNotifications } from "@/modules/notifications/notifications.service";

export const metadata: Metadata = {
  title: "Notifications",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function Notifications() {
  const { user } = await requireUser();
  const items = await listNotifications(user.id);
  const unreadCount = items.filter((n) => !n.readAt).length;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <Bell className="h-5 w-5 stroke-[2]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Notifications
              </h1>
              {unreadCount > 0 && (
                <span className="inline-flex items-center rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white">
                  {unreadCount} new
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Updates on your listings, test drives, and purchase requests
            </p>
          </div>
        </div>

        {unreadCount > 0 && (
          <form action={markAllReadAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:border-brand/40 hover:bg-slate-50 hover:text-brand-dark"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all as read
            </button>
          </form>
        )}
      </div>

      {/* Empty State */}
      {!items.length ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-6 py-14 text-center shadow-sm">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Bell className="h-6 w-6" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            You&apos;re all caught up
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Nothing yet. Updates about your listings, test drives, and requests
            will appear here.
          </p>
        </div>
      ) : (
        /* Notifications List */
        <ul className="space-y-3">
          {items.map((n) => {
            const isUnread = !n.readAt;
            return (
              <li
                key={n.id}
                className={`group relative rounded-2xl border p-5 shadow-sm transition-all duration-200 ${
                  isUnread
                    ? "border-brand/30 bg-brand-light/40 hover:border-brand/50"
                    : "border-slate-200/80 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-3">
                    {/* Unread indicator dot */}
                    <span
                      aria-hidden="true"
                      className={`mt-2 h-2 w-2 shrink-0 rounded-full ${
                        isUnread ? "bg-brand" : "bg-transparent"
                      }`}
                    />

                    <div className="min-w-0">
                      <h2
                        className={`text-sm tracking-tight ${
                          isUnread
                            ? "font-semibold text-slate-900"
                            : "font-medium text-slate-800"
                        }`}
                      >
                        {n.title}
                      </h2>
                      <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                        {n.body}
                      </p>

                      {/* Metadata & Action Link */}
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {n.createdAt.toLocaleString("en-IN")}
                        </span>

                        {n.link && (
                          <Link
                            href={n.link}
                            className="inline-flex items-center gap-0.5 font-semibold text-brand-dark transition-colors hover:text-brand hover:underline"
                          >
                            View details
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Single mark-as-read button */}
                  {isUnread && (
                    <form action={markReadAction} className="shrink-0">
                      <input type="hidden" name="id" value={n.id} />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 shadow-sm transition-colors hover:border-brand/40 hover:text-brand-dark"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Mark read
                      </button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}