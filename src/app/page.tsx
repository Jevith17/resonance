import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/features/dashboard/components/dashboard-sidebar";
import { DashboardView } from "@/features/dashboard/views/dashboard-view";
import { LandingView } from "@/features/landing/views/landing-view";

export default async function HomePage() {
  const { userId, orgId } = await auth();

  if (!userId) {
    return <LandingView />;
  }

  if (!orgId) {
    redirect("/org-selection");
  }

  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value === "true";

  return (
    <SidebarProvider defaultOpen={defaultOpen} className="h-svh">
      <DashboardSidebar />
      <SidebarInset className="min-h-0 min-w-0">
        <main className="flex min-h-0 flex-1 flex-col">
          <DashboardView />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
