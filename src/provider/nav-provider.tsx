"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

import { useSession } from "@/hooks/queries/use-session";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import SideMenu from "@/components/parts/side-menu";

export default function NavProvider({ children }: { children: ReactNode }) {
  const { data: user, isPending, isError, refetch } = useSession();

  const router = useRouter();

  useEffect(() => {
    if (!isPending && !isError && !user) {
      router.replace("/auth/login");
    }
  }, [isPending, isError, user, router]);

  if (isPending) {
    return (
      <div className="flex h-dvh items-center justify-center">
        <Loader2 className="size-6 animate-spin" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4">
        <p className="text-destructive text-sm">Failed to load session.</p>

        <Button variant="outline" onClick={() => refetch()}>
          Try Again
        </Button>
      </div>
    );
  }

  if (!user) return null;

  return (
    <SidebarProvider className="h-dvh min-h-0 overflow-hidden">
      <SideMenu />

      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex shrink-0 items-center px-1">
          <SidebarTrigger />
        </div>

        <div
          id="navbar-provider"
          className="mx-auto flex min-h-0 w-full max-w-300 flex-1 flex-col overflow-y-auto px-1"
        >
          {children}
        </div>
      </main>
    </SidebarProvider>
  );
}
