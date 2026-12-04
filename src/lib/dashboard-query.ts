import { queryOptions } from "@tanstack/react-query";
import { getDashboard, getAdminOverview } from "./minotaur.functions";

export const dashboardQuery = queryOptions({ queryKey: ["dashboard"], queryFn: () => getDashboard() });
export const adminQuery = queryOptions({ queryKey: ["admin"], queryFn: () => getAdminOverview() });
