import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, CheckCircle, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { createRole, fetchPermissionCatalog } from "@/features/roles-users/api";

const fallbackPermissionGroups = [
  {
    id: "core-management",
    title: "Core Management",
    permissions: [
      { id: "manage-admins", label: "Manage Admin Accounts" },
      { id: "manage-users", label: "Manage End Users" },
      { id: "manage-roles", label: "Create & Assign Roles" },
    ],
  },
  {
    id: "courses-services",
    title: "Courses & Services",
    permissions: [
      { id: "view-course-catalog", label: "View Full Course Catalog" },
      { id: "add-course", label: "Create New Courses" },
      { id: "edit-course", label: "Edit Existing Courses" },
      { id: "delete-course", label: "Delete Courses" },
      { id: "manage-course-content", label: "Manage Course Modules & Content" },
      { id: "manage-course-media", label: "Manage Course Media & Assets" },
      { id: "manage-course-pricing", label: "Manage Course Pricing & Discounts" },
      { id: "schedule-course", label: "Schedule Course Availability" },
      { id: "archive-course", label: "Archive / Restore Courses" },
      { id: "publish-services", label: "Publish & Unpublish Courses & Services" },
      { id: "view-services-analytics", label: "View Course & Service Analytics" },
      { id: "export-course-data", label: "Export Course Data & Reports" },
      { id: "view-webinars", label: "View All Webinars" },
      { id: "manage-webinars", label: "Create & Manage Webinars" },
      { id: "view-podcasts", label: "View Podcasts Library" },
      { id: "manage-podcasts", label: "Create & Manage Podcasts" },
      { id: "view-job-postings", label: "View Job Postings" },
      { id: "manage-job-postings", label: "Create & Manage Job Postings" },
      { id: "view-events", label: "View Events & Workshops" },
      { id: "manage-events", label: "Create & Manage Events & Workshops" },
      { id: "promote-offerings", label: "Promote Courses, Webinars, Podcasts, Jobs & Events" },
    ],
  },
  {
    id: "course-applicants",
    title: "Course Applicants & Enrollment",
    permissions: [
      { id: "view-course-applicants", label: "View Candidates Who Applied" },
      { id: "approve-course-applicants", label: "Approve / Reject Applications" },
      { id: "manage-enrollments", label: "Manage Enrollments & Batches" },
      { id: "lock-applicant-data", label: "Lock Applicant Data Against Misuse" },
      { id: "download-applicant-data", label: "Download / Export Applicant Data" },
      { id: "manage-applicant-notes", label: "Manage Internal Notes on Applicants" },
      { id: "escalate-applicant-issues", label: "Escalate Applicant Issues & Flag Misuse" },
      { id: "audit-applicant-access", label: "Audit Candidate Data Access" },
    ],
  },
  {
    id: "verification",
    title: "Verification Workflow",
    permissions: [
      { id: "initiate-verification", label: "Initiate Verification Process" },
      { id: "fill-verification-details", label: "Fill Verification Details & Notes" },
      { id: "verify-candidates", label: "Initial Verification of Candidates" },
      { id: "update-status", label: "Update Verification Status" },
      { id: "request-reverification", label: "Request / Handle Reverification" },
      { id: "upload-documents", label: "Upload Supporting Documents" },
      { id: "assign-verifiers", label: "Assign Verifiers & Reviewers" },
      { id: "close-verification", label: "Close Verification Cases" },
    ],
  },
  {
    id: "financial",
    title: "Financial Controls",
    permissions: [
      { id: "view-payments", label: "View Payment Dashboard" },
      { id: "process-refunds", label: "Process Refunds" },
      { id: "manage-billing", label: "Manage Billing Configuration" },
    ],
  },
  {
    id: "reporting",
    title: "Insights & Reporting",
    permissions: [
      { id: "view-reports", label: "View Reports & Analytics" },
      { id: "export-data", label: "Export Platform Data" },
      { id: "schedule-reports", label: "Schedule Automated Reports" },
    ],
  },
  {
    id: "platform-access",
    title: "Platform Access",
    permissions: [
      { id: "view-application", label: "View Entire Application" },
      { id: "read-all-data", label: "Read All Platform Data" },
      { id: "create-records", label: "Create Records Across Modules" },
      { id: "modify-settings", label: "Modify Platform Settings & Configuration" },
      { id: "manage-integrations", label: "Manage External Integrations" },
    ],
  },
];

interface RoleFormState {
    name: string;
    description: string;
    permissions: Set<string>;
}

export function AddRole() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [permissionGroups, setPermissionGroups] = useState(fallbackPermissionGroups);
  const [formState, setFormState] = useState<RoleFormState>({
    name: "",
    description: "",
    permissions: new Set(
      fallbackPermissionGroups.flatMap((group) => group.permissions.map((perm) => perm.id))
    ),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoadingPermissions, setIsLoadingPermissions] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const loadPermissionCatalog = async () => {
      try {
        setIsLoadingPermissions(true);
        const response = await fetchPermissionCatalog();
        if (response.permissions?.length) {
          setPermissionGroups(response.permissions);
          setFormState((prev) => ({
            ...prev,
            permissions: new Set(
              response.permissions.flatMap((group) => group.permissions.map((perm) => perm.id))
            ),
          }));
        }
      } catch (error: any) {
        toast({
          title: "Failed to load permissions",
          description: error?.message || "Using fallback permissions.",
          variant: "destructive",
        });
        setPermissionGroups(fallbackPermissionGroups);
      } finally {
        setIsLoadingPermissions(false);
      }
    };

    loadPermissionCatalog();
  }, [toast]);

  const handleInputChange = (field: keyof RoleFormState, value: string) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handlePermissionToggle = (permissionId: string) => {
    setFormState((prev) => {
      const updated = new Set(prev.permissions);
      if (updated.has(permissionId)) {
        updated.delete(permissionId);
      } else {
        updated.add(permissionId);
      }
      return { ...prev, permissions: updated };
    });
  };

  const handleSelectAll = (groupId: string) => {
    setFormState((prev) => {
      const group = permissionGroups.find((g) => g.id === groupId);
      if (!group) return prev;
      const updated = new Set(prev.permissions);
      const hasAll = group.permissions.every((perm) => updated.has(perm.id));
      group.permissions.forEach((perm) => {
        if (hasAll) {
          updated.delete(perm.id);
        } else {
          updated.add(perm.id);
        }
      });
      return { ...prev, permissions: updated };
    });
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formState.name.trim()) newErrors.name = "Role name is required";
    if (!formState.description.trim()) newErrors.description = "Role description is required";
    if (formState.permissions.size === 0) {
      newErrors.permissions = "Select at least one permission for the role";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setIsSubmitting(true);
    const permissionIds = Array.from(formState.permissions);
    const permissionsPayload = permissionIds.reduce<Record<string, boolean>>((acc, id) => {
      acc[id] = true;
      return acc;
    }, {});

    try {
      await createRole({
        roleName: formState.name.trim(),
        description: formState.description.trim(),
        permissionIds,
        permissions: permissionsPayload,
      });
      toast({
        title: "Role created",
        description: `${formState.name.trim()} is now available in the system.`,
      });
      navigate("/super-admin?view=roles-users");
    } catch (error: any) {
      toast({
        title: "Failed to create role",
        description: error?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("/super-admin?view=roles-users")}
          className="text-xs"
        >
          <ArrowLeft className="h-3 w-3 mr-1" />
          Back
        </Button>
        <div>
          <h1 className="text-lg font-bold text-gray-900">Create New Role</h1>
          <p className="text-[10px] text-gray-600 font-medium mt-1">
            Define role responsibilities and assign precise permissions for the team.
          </p>
        </div>
      </div>

      <Card className="border border-gray-200 shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold text-gray-900">Role Details</CardTitle>
          <p className="text-[10px] text-gray-600 font-medium">
            Basic information about this role.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-medium text-gray-700">
                Role Name <span className="text-red-500">*</span>
              </Label>
              <Input
                value={formState.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                placeholder="Enter role name"
                className="text-[10px] h-8 border-gray-300 placeholder:text-[10px]"
              />
              {errors.name && <p className="text-[10px] text-red-600">{errors.name}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] font-medium text-gray-700">
              Description <span className="text-red-500">*</span>
            </Label>
            <Textarea
              value={formState.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              placeholder="Describe the responsibilities for this role"
              className="text-[10px] min-h-[100px] border-gray-300 placeholder:text-[10px]"
            />
            {errors.description && (
              <p className="text-[10px] text-red-600">{errors.description}</p>
            )}
          </div>
        </CardContent>
      </Card>

  <Card className="border border-gray-200 shadow-md">
    <CardHeader className="pb-3">
      <CardTitle className="text-sm font-bold text-gray-900">Assign Permissions</CardTitle>
      <p className="text-[10px] text-gray-600 font-medium">
        Choose the access controls this role should have across the admin portal.
      </p>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {permissionGroups.map((group) => {
          const groupPermissions = group.permissions.map((perm) => perm.id);
          const hasAll = groupPermissions.every((perm) =>
            formState.permissions.has(perm)
          );

          return (
            <div
              key={group.id}
              className="border border-gray-200 rounded-lg p-3 space-y-3 hover:border-purple-300 transition-all"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-gray-900">{group.title}</h3>
                  <p className="text-[10px] text-gray-600 mt-0.5">
                    {hasAll
                      ? "All permissions selected"
                      : "Choose the required permissions"}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-[10px] h-7 px-2 border-purple-200 text-purple-700"
                  onClick={() => handleSelectAll(group.id)}
                  disabled={isLoadingPermissions}
                >
                  {hasAll ? "Clear" : "Select All"}
                </Button>
              </div>

              <div className="space-y-2">
                {group.permissions.map((permission) => (
                  <label
                    key={permission.id}
                    className="flex items-start gap-3 text-xs text-gray-700 border border-gray-200 rounded-md px-3 py-2 hover:border-purple-300 transition-all"
                  >
                    <Checkbox
                      checked={formState.permissions.has(permission.id)}
                      onCheckedChange={() => handlePermissionToggle(permission.id)}
                      className="mt-1 h-3 w-3 border-gray-300"
                      disabled={isLoadingPermissions}
                    />
                    <span>{permission.label}</span>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {errors.permissions && (
        <p className="text-[10px] text-red-600">{errors.permissions}</p>
      )}
    </CardContent>
  </Card>

      <div className="flex items-center justify-end gap-2">
        <Button
          variant="outline"
          className="text-xs h-8 border-gray-300"
          onClick={() => navigate("/super-admin?view=roles-users")}
        >
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          className="text-xs h-8 bg-purple-600 hover:bg-purple-700 text-white shadow-md hover:shadow-lg transition-all"
          disabled={isSubmitting}
        >
          {isSubmitting ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <CheckCircle className="h-3 w-3 mr-1" />}
          {isSubmitting ? "Creating..." : "Create Role"}
        </Button>
      </div>
    </div>
  );
}

