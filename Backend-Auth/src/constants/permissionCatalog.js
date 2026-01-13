export const permissionGroups = [
  {
    id: 'core-management',
    title: 'Core Management',
    permissions: [
      { id: 'manage-admins', label: 'Manage Admin Accounts' },
      { id: 'approve-role-requests', label: 'Approve Role Requests' },
      { id: 'configure-access', label: 'Configure Access Policies' },
    ],
  },
  {
    id: 'courses-services',
    title: 'Courses & Services',
    permissions: [
      { id: 'view-course-catalog', label: 'View Full Course Catalog' },
      { id: 'publish-course-content', label: 'Publish & Update Course Content' },
      { id: 'manage-service-offerings', label: 'Manage Service Offerings' },
      { id: 'assign-service-owners', label: 'Assign Service Owners' },
    ],
  },
  {
    id: 'verification-workflow',
    title: 'Verification Workflow',
    permissions: [
      { id: 'initiate-verification', label: 'Initiate Verification Process' },
      { id: 'assign-verifiers', label: 'Assign Verifiers' },
      { id: 'review-verification', label: 'Review Verification Outcomes' },
      { id: 'override-verification', label: 'Override Verification Decisions' },
    ],
  },
  {
    id: 'financial-controls',
    title: 'Financial Controls',
    permissions: [
      { id: 'view-payments', label: 'View Payment Dashboard' },
      { id: 'issue-refunds', label: 'Issue Refunds' },
      { id: 'manage-discounts', label: 'Manage Discounts & Credits' },
      { id: 'access-invoices', label: 'Access Invoices & Billing' },
    ],
  },
  {
    id: 'insights-reporting',
    title: 'Insights & Reporting',
    permissions: [
      { id: 'view-reports', label: 'View Reports & Analytics' },
      { id: 'schedule-reports', label: 'Schedule Automated Reports' },
      { id: 'export-data', label: 'Export Platform Data' },
    ],
  },
  {
    id: 'platform-access',
    title: 'Platform Access',
    permissions: [
      { id: 'view-application', label: 'View Entire Application' },
      { id: 'manage-sessions', label: 'Manage Active Sessions' },
      { id: 'impersonate-users', label: 'Impersonate Users' },
    ],
  },
];

const legacyPermissionLabels = {
  Dashboard: 'Dashboard Access',
  Users: 'Manage Users',
  Jobs: 'Manage Jobs',
  Roles: 'Manage Roles',
  Reports: 'Access Reports',
  Settings: 'Manage Settings',
  Billing: 'Billing Access',
  Inbox: 'Inbox Access',
};

export const permissionLabelMap = permissionGroups.reduce((acc, group) => {
  group.permissions.forEach((permission) => {
    acc[permission.id] = permission.label;
  });
  return acc;
}, { ...legacyPermissionLabels });

