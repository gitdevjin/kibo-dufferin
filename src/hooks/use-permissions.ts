import { useSession } from "@/hooks/queries/use-session";

export function usePermissions() {
  const { data: user, isPending, error } = useSession();

  const isManager = user?.role === "MANAGER";
  const isCashier = user?.role === "CASHIER";

  return {
    user,
    isPending,
    error,

    isManager,
    isCashier,

    canEditHistory: isManager,
    canManageProducts: isManager,
    canViewCostPrice: isManager,
    canViewReports: isManager,
    canViewStatistics: isManager,
    canManageClosures: isManager,
    canViewRecommendations: isManager,
  };
}
