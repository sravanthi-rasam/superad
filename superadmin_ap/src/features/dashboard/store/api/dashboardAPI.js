import { apiRequest } from "../../../../utils/api.js";

export async function fetchDashboardStats() {
  const response = await apiRequest("/auth/superadmin/dashboard-stats", {
    method: "GET",
  });
  return response;
}

