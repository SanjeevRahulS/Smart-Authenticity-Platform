import { AdminClient } from "@/components/AdminClient";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { MESSAGES } from "@/lib/messages";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authed = await isAdminAuthenticated();

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900">
          {MESSAGES.admin.heading}
        </h1>
        <p className="text-base text-slate-700">{MESSAGES.admin.intro}</p>
      </section>

      <AdminClient initialAuthenticated={authed} />
    </div>
  );
}
