import { queryOptions } from "@tanstack/react-query";
import { getStudentServices } from "./student-services.functions";
import { getAdminOperations } from "./admin-operations.functions";
export const studentServicesQuery = queryOptions({ queryKey: ["student-services"], queryFn: () => getStudentServices() });
export const adminOperationsQuery = queryOptions({ queryKey: ["admin-operations"], queryFn: () => getAdminOperations() });
