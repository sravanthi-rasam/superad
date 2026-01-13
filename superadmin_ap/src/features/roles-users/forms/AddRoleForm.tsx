import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { createRole, fetchPermissionCatalog, RolesOverviewResponse } from "@/features/roles-users/api";

interface RoleFormState {
  name: string;
  description: string;
  permissions: Set<string>;
}

interface AddRoleFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export const AddRoleForm = ({ onSuccess, onCancel }: AddRoleFormProps) => {
  const { toast } = useToast();
  const [formState, setFormState] = useState<RoleFormState>({
    name: "",
    description: "",
    permissions: new Set(),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ["roles", "permission-catalog"],
    queryFn: fetchPermissionCatalog,
  });

  useEffect(() => {
    if (data?.permissions) {
      const ids = data.permissions.flatMap((group) => group.permissions.map((perm) => perm.id));
      setFormState((prev) => ({
        ...prev,
        permissions: new Set(ids),
      }));
    }
  }, [data]);

  const permissionGroups = data?.permissions ?? [];

  const mutation = useMutation({
    mutationFn: (payload: { roleName: string; description: string; permissionIds: string[] }) => createRole(payload),
    onSuccess: () => {
      toast({ title: "Role created", description: "The role has been created successfully." });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create role",
        description: error?.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleInputChange = (field: keyof RoleFormState, value: string) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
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

  const handleSubmit = () => {
    if (!validate()) return;
    mutation.mutate({
      roleName: formState.name.trim(),
      description: formState.description.trim(),
      permissionIds: Array.from(formState.permissions),
    });
  };

  const isSaving = mutation.isPending;

  return (
    <>
      <Card className="border border-gray-200 shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold text-gray-900">Role Details</CardTitle>
          <p className="text-[10px] text-gray-600 font-medium">Basic information about this role.</p>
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
            {errors.description && <p className="text-[10px] text-red-600">{errors.description}</p>}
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
          {isLoading ? (
            <div className="text-xs text-gray-500">Loading permission catalog...</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {permissionGroups.map((group) => {
                const groupPermissions = group.permissions.map((perm) => perm.id);
                const hasAll = groupPermissions.every((perm) => formState.permissions.has(perm));
                return (
                  <div
                    key={group.id}
                    className="border border-gray-200 rounded-lg p-3 space-y-3 hover:border-purple-300 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-xs font-bold text-gray-900">{group.title}</h3>
                        <p className="text-[10px] text-gray-600 mt-0.5">
                          {hasAll ? "All permissions selected" : "Choose the required permissions"}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-[10px] h-7 px-2 border-purple-200 text-purple-700"
                        onClick={() => handleSelectAll(group.id)}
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
                          />
                          <span>{permission.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {errors.permissions && <p className="text-[10px] text-red-600">{errors.permissions}</p>}
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-2">
        <Button variant="outline" className="text-xs h-8 border-gray-300" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={isSaving}
          className="text-xs h-8 bg-purple-600 hover:bg-purple-700 text-white shadow-md hover:shadow-lg transition-all"
        >
          {isSaving ? "Saving..." : "Create Role"}
        </Button>
      </div>
    </>
  );
};

