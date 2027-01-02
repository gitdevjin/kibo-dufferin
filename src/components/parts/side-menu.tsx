"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

import {
  Van,
  ChartNoAxesCombined,
  Home,
  ScanBarcode,
  Calculator,
  FileChartColumn,
  CalendarDays,
  LogOut,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { usePermissions } from "@/hooks/use-permissions";
import { cn } from "@/lib/utils";

export default function SideMenu() {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { setOpenMobile } = useSidebar();

  const { user, isManager, canViewReports, canViewStatistics } =
    usePermissions();

  // Navigation items
  const items = [
    {
      title: "Home",
      url: "/",
      icon: Home,
      visible: true,
    },
    {
      title: "Store Calendar",
      url: "/store-calendar",
      icon: CalendarDays,
      visible: true,
    },
    {
      title: "Inventory",
      url: "/inventory",
      icon: ScanBarcode,
      visible: true,
    },
    {
      title: "Daily Count",
      url: "/count",
      icon: Calculator,
      visible: true,
    },
    {
      title: "Weekly Order",
      url: "/weekly",
      icon: Van,
      visible: true,
    },
    {
      title: "Daily Report",
      url: "/report",
      icon: FileChartColumn,
      visible: canViewReports,
    },
    {
      title: "Statistics",
      url: "/statistics",
      icon: ChartNoAxesCombined,
      visible: canViewStatistics,
    },
  ];

  // Logout
  const handleLogout = async () => {
    setOpenMobile(false);

    localStorage.removeItem("token");

    await queryClient.cancelQueries();

    queryClient.clear();

    window.location.replace("/auth/login");
  };

  return (
    <Sidebar>
      <SidebarContent className="p-2">
        <SidebarGroup className="gap-2">
          {/* Logo */}
          <SidebarGroupLabel className="mb-2 text-2xl">
            <span className="bg-linear-to-r from-green-700 via-emerald-500 to-green-400 bg-clip-text text-xl font-bold text-transparent">
              &nbsp;&nbsp;KIBO&nbsp;Dufferin
            </span>
          </SidebarGroupLabel>

          {/* Navigation */}
          <SidebarGroupContent>
            <SidebarMenu className="gap-4 p-2 pr-0">
              {items
                .filter((item) => item.visible)
                .map((item) => {
                  const isActive =
                    pathname === item.url ||
                    (item.url !== "/" && pathname.startsWith(`${item.url}/`));

                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        className={cn(
                          "min-h-11 cursor-pointer",
                          "[&>svg]:h-6 [&>svg]:w-6",
                          isActive &&
                            "data-[active=true]:bg-emerald-100 data-[active=true]:text-emerald-800",
                          isActive &&
                            "dark:data-[active=true]:bg-emerald-950 dark:data-[active=true]:text-emerald-300",
                        )}
                      >
                        <Link
                          href={item.url}
                          className="flex items-center gap-4"
                          onClick={() => setOpenMobile(false)}
                        >
                          <item.icon />

                          <span className="text-xl font-normal tracking-wider">
                            {item.title}
                          </span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* User information */}
      <SidebarFooter className="gap-3 border-t p-4">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-full",
              isManager
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
            )}
          >
            {isManager ? (
              <ShieldCheck className="size-5" />
            ) : (
              <UserRound className="size-5" />
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <span className="truncate text-sm font-semibold">{user?.name}</span>

            <span
              className={cn(
                "text-xs font-medium",
                isManager
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-blue-600 dark:text-blue-400",
              )}
            >
              {isManager ? "Manager" : "Cashier"}
            </span>
          </div>
        </div>

        {/* Logout */}
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleLogout}
              className="h-11 cursor-pointer gap-3 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950"
            >
              <LogOut className="size-5" />
              <span className="text-base">Logout</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
