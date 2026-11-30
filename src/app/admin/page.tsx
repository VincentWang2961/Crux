import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { isAdmin } from "@/lib/admin-auth";
import { getAvailability } from "@/lib/availability";
import { getContentState } from "@/lib/content";

export const metadata: Metadata = {
  title: "Admin · Vincent Wang",
  robots: { index: false, follow: false },
};

// The admin dashboard: edit every section of the site, and paint availability by date.
// Reached from the hero ("admin@<password>" typed over the name). The session cookie is
// verified here on every request; without it you are sent back to the home page.
async function Editor() {
  await connection(); // the session check and the window both read the clock
  if (!(await isAdmin())) redirect("/");
  const [state, availability] = await Promise.all([getContentState(), getAvailability()]);
  return <AdminDashboard content={state.content} defaults={state.defaults} updated={state.updated} availability={availability} />;
}

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-[max(1.25rem,env(safe-area-inset-left))] py-8 sm:px-10 sm:py-12">
      <Suspense fallback={<p className="text-xs text-muted-foreground">checking session…</p>}>
        <Editor />
      </Suspense>
    </main>
  );
}
