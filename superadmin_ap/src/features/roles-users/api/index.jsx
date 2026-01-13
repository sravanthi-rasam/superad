import { apiRequest } from "../../../utils/api.js";

export const fetchSuperAdminUsers = () =>
  apiRequest("/organizations/superadmin/users", {
    method: "GET",
  });

export const fetchRolesOverview = () =>
  apiRequest("/roles/superadmin/overview", {
    method: "GET",
  });

export const fetchPermissionCatalog = () =>
  apiRequest("/roles/permissions/catalog", {
    method: "GET",
  });

export const createRole = (payload) => {
  const { organizationId = "superadmin", ...rest } = payload;
  return apiRequest(`/roles/${organizationId}`, {
    method: "POST",
    body: JSON.stringify({
      ...rest,
      status: "Active",
    }),
  });
};

export const fetchSuperAdminRoleOptions = () =>
  apiRequest("/roles?organizationId=superadmin", {
    method: "GET",
  });

export const createSuperAdminUser = (payload) => {
  const { organizationId = "superadmin", ...rest } = payload;
  return apiRequest(`/users/${organizationId}`, {
    method: "POST",
    body: JSON.stringify(rest),
  });
};

export const toggleUserStatus = (userId, organizationId, isActive) =>
  apiRequest(
    `/auth/superadmin/users/${userId}/toggle-status?organizationId=${organizationId}`,
    {
      method: "POST",
      body: JSON.stringify({ isActive }),
    }
  );

