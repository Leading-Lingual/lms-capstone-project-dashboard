"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { useCurrentUserQuery } from "@/actions/auth/auth.queries";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: user, isPending } = useCurrentUserQuery();

  useEffect(() => {
    if (!isPending && !user) router.replace("/login");
  }, [isPending, router, user]);

  if (!user) {
    return (
      <div
        className="flex min-h-dvh items-center justify-center"
        role="status"
        aria-label="Loading"
      >
        <LoaderCircle className="size-8 animate-spin text-muted-foreground" aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className=" bg-muted/40 md:flex overflow-hidden">
      <DashboardSidebar user={user} />
      <main className="mx-auto w-full  max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 overflow-auto">
        {children}
      </main>
    </div>
  );
}
