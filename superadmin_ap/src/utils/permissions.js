export const hasPermission = (userPermissions, permission) => {
  if (!userPermissions || !userPermissions.permissions) {
    return false;
  }
  return userPermissions.permissions.includes(permission);
};

export const hasAnyPermission = (userPermissions, permissions) => {
  if (!userPermissions || !userPermissions.permissions) {
    return false;
  }
  return permissions.some((permission) =>
    userPermissions.permissions.includes(permission)
  );
};

export const hasAllPermissions = (userPermissions, permissions) => {
  if (!userPermissions || !userPermissions.permissions) {
    return false;
  }
  return permissions.every((permission) =>
    userPermissions.permissions.includes(permission)
  );
};

export const hasRole = (userPermissions, role) => {
  if (!userPermissions || !userPermissions.roles) {
    return false;
  }
  return userPermissions.roles.includes(role);
};

export const hasAnyRole = (userPermissions, roles) => {
  if (!userPermissions || !userPermissions.roles) {
    return false;
  }
  return roles.some((role) => userPermissions.roles.includes(role));
};

export const hasAllRoles = (userPermissions, roles) => {
  if (!userPermissions || !userPermissions.roles) {
    return false;
  }
  return roles.every((role) => userPermissions.roles.includes(role));
};

export const isSuperAdmin = (userPermissions) => {
  return hasRole(userPermissions, "SUPER_ADMIN") || hasRole(userPermissions, "superadmin");
};

export const isAdmin = (userPermissions) => {
  return hasRole(userPermissions, "ADMIN");
};

export const Permissions = {
  MANAGE_COURSES: "course:manage",
  MANAGE_WEBINARS: "webinar:manage",
  MANAGE_EVENTS: "events:manage",
  MANAGE_JOBS_LIST: "jobs:list:manage",
  MANAGE_JOB_VISIBILITY: "job:visibility:manage",
  MANAGE_VERIFICATIONS: "verifications:manage",
  MANAGE_JOBS: "job:manage",
  MANAGE_CANDIDATES: "candidate:manage",
  MANAGE_JOB_CANDIDATES: "jobcandidate:manage",
  MANAGE_VENDORS: "vendor:manage",
  MANAGE_ROLES: "roles:manage",
  MANAGE_PERMISSIONS: "permissions:manage",
};

export const Roles = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ADMIN: "ADMIN",
  SUPERADMIN_USER: "SUPERADMIN_USER",
};


