import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Users, Shield, MoreVertical, Power, PowerOff } from "lucide-react";
import {
  fetchRolesOverview,
  fetchSuperAdminUsers,
  toggleUserStatus,
  RoleSummary,
  SuperAdminUser,
  ToggleUserStatusResponse,
} from "@/features/roles-users/api";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const RolesUsersView = () => {
  const [activeSection, setActiveSection] = useState<"users" | "roles">("users");
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Toggle user status mutation
  const toggleStatusMutation = useMutation<ToggleUserStatusResponse, Error, { userId: string; organizationId: string; isActive: boolean }>({
    mutationFn: ({ userId, organizationId, isActive }: { userId: string; organizationId: string; isActive: boolean }) =>
      toggleUserStatus(userId, organizationId, isActive),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["superadmin", "users"] });
      toast({
        description: data?.message || "User status updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        description: error?.message || "Failed to update user status",
        variant: "destructive",
      });
    },
  });

  // Only fetch when user navigates to roles-users tab
  const [shouldFetchUsers, setShouldFetchUsers] = useState(false);
  const [shouldFetchRoles, setShouldFetchRoles] = useState(false);
  
  useEffect(() => {
    // Enable fetch only when component is mounted (user navigated here)
    setShouldFetchUsers(true);
    setShouldFetchRoles(true);
  }, []);

  const {
    data: usersResponse,
    isLoading: usersLoading,
    error: usersError,
  } = useQuery({
    queryKey: ["superadmin", "users"],
    queryFn: fetchSuperAdminUsers,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60,
    retry: false,
    enabled: shouldFetchUsers, // Only fetch when user navigates here
    select: (data) => {
      const rawUsers = data?.users ?? [];
      // Filter: list only SUPERADMIN_USER type (sub-users under superadmin)
      return {
        users: rawUsers
          .filter((u: any) => {
            const type = (u.userType || "").toUpperCase();
            return type === "SUPERADMIN_USER";
          })
          .map((u: any) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            username: u.username,
            phoneNumber: u.phoneNumber,
            status: u.status,
            role: u.roles?.[0]?.name ?? "",
            createdAt: u.createdAt,
          })) as SuperAdminUser[],
      };
    },
  });

  const {
    data: rolesResponse,
    isLoading: rolesLoading,
    error: rolesError,
  } = useQuery({
    queryKey: ["superadmin", "roles-overview"],
    queryFn: fetchRolesOverview,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60,
    retry: false,
    enabled: shouldFetchRoles, // Only fetch when user navigates here
  });

  useEffect(() => {
    if (usersError) {
      toast({
        title: "Failed to load users",
        description: (usersError as Error).message || "Please try again.",
        variant: "destructive",
      });
    }
  }, [usersError, toast]);

  useEffect(() => {
    if (rolesError) {
      toast({
        title: "Failed to load roles",
        description: (rolesError as Error).message || "Please try again.",
        variant: "destructive",
      });
    }
  }, [rolesError, toast]);

  const users: SuperAdminUser[] = usersResponse?.users ?? [];
  const roles: RoleSummary[] = rolesResponse?.roles ?? [];
  const isUsers = activeSection === "users";
  const isLoading = isUsers ? usersLoading : rolesLoading;

  const renderStatusBadge = (status?: string) => {
    const normalized = (status || "").toLowerCase();
    const isActive = normalized === "active" || normalized === "enabled";
    const label = isActive ? "Active" : "Deactive";
    return (
      <Badge
        className={cn(
          "text-[10px] font-medium px-2 py-0.5 rounded-full border",
          isActive
            ? "bg-green-100 text-green-700 border-green-300"
            : "bg-red-100 text-red-700 border-red-300",
        )}
      >
        {label}
      </Badge>
    );
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Roles & Users Management</h1>
          <p className="text-[10px] text-gray-600 font-medium mt-1">
            Manage system roles, assign permissions, and control user access.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={isUsers ? "default" : "outline"}
            className={`text-xs h-8 px-3 shadow-sm ${
              isUsers ? "bg-purple-600 hover:bg-purple-700 text-white" : "border-purple-200 text-purple-700"
            }`}
            onClick={() => setActiveSection("users")}
          >
            <Users className="h-3 w-3 mr-1.5" />
            Users
          </Button>
          <Button
            variant={!isUsers ? "default" : "outline"}
            className={`text-xs h-8 px-3 shadow-sm ${
              !isUsers ? "bg-purple-600 hover:bg-purple-700 text-white" : "border-purple-200 text-purple-700"
            }`}
            onClick={() => setActiveSection("roles")}
          >
            <Shield className="h-3 w-3 mr-1.5" />
            Roles
          </Button>
        </div>
      </div>

      <Card className="border border-gray-200 shadow-md">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div className="space-y-1">
            <CardTitle className="text-sm font-bold text-gray-900">
              {isUsers ? "Users List" : "Roles List"}
            </CardTitle>
            <p className="text-[10px] text-gray-600 font-medium">
              {isUsers
                ? "View and manage platform users, their roles, and current status."
                : "View role definitions, assigned users, and configured permissions."}
            </p>
          </div>
          <Button
            className="text-xs h-8 px-3 bg-purple-600 hover:bg-purple-700 text-white shadow-md hover:shadow-lg transition-all"
            onClick={() =>
              navigate(isUsers ? "/super-admin/roles-users/add-user" : "/super-admin/roles-users/add-role")
            }
          >
            <Plus className="h-3 w-3 mr-1.5" />
            {isUsers ? "Add User" : "Add Role"}
          </Button>
        </CardHeader>
        <CardContent className="-mx-2 md:mx-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-10">
              <div className="text-center text-xs text-gray-500">Loading {isUsers ? "users" : "roles"}...</div>
            </div>
          ) : isUsers ? (
            <div className="overflow-x-auto">
              <Table className="w-full table-fixed">
                <TableHeader>
                  <TableRow className="bg-purple-50">
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 w-[20%]">Name</TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 w-[30%]">Email</TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 w-[20%]">Mobile</TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 w-[15%]">Role</TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 w-[15%] text-right">
                      isActive
                    </TableHead>
                  <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 w-[10%] text-right">
                    Actions
                  </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-xs py-6 text-gray-500">
                        No users found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    users.map((user) => (
                      <TableRow key={user.id} className="hover:bg-gray-50">
                        <TableCell className="text-xs font-medium text-gray-900 px-4 py-2">{user.name}</TableCell>
                        <TableCell className="text-[10px] text-gray-600 px-4 py-2">{user.email}</TableCell>
                        <TableCell className="text-[10px] text-gray-600 px-4 py-2">{user.phoneNumber || "—"}</TableCell>
                        <TableCell className="text-[10px] text-gray-600 px-4 py-2">
                          <Badge className="text-[10px] font-medium bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                            {user.role || "User"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-[10px] px-4 py-2 text-right">{renderStatusBadge(user.status)}</TableCell>
                        <TableCell className="text-[10px] px-4 py-2">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button size="sm" variant="outline" className="text-xs h-7 border-gray-300 hover:bg-gray-50">
                                <MoreVertical className="h-3 w-3" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40">
                              <DropdownMenuItem
                                onClick={() => {
                                  // Send the desired state: if currently active, send false to deactivate; if inactive, send true to activate
                                  const currentIsActive = user.status?.toLowerCase() === 'active';
                                  const desiredIsActive = !currentIsActive;
                                  toggleStatusMutation.mutate({
                                    userId: user.id,
                                    organizationId: "superadmin",
                                    isActive: desiredIsActive,
                                  });
                                }}
                                className="text-xs cursor-pointer"
                              >
                                {user.status?.toLowerCase() === 'active' ? (
                                  <>
                                    <PowerOff className="h-3 w-3 mr-2" />
                                    Deactivate
                                  </>
                                ) : (
                                  <>
                                    <Power className="h-3 w-3 mr-2" />
                                    Activate
                                  </>
                                )}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="space-y-3">
              <Table className="w-full">
                <TableHeader>
                  <TableRow className="bg-purple-50">
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 w-[15%]">Role ID</TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 w-[20%]">Role Name</TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 w-[20%]">
                      Users Assigned
                    </TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2">Permissions</TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 w-[15%] text-right">
                      Updated On
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {roles.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-xs py-6 text-gray-500">
                        No roles found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    roles.map((role) => (
                      <TableRow key={role.id} className="hover:bg-gray-50">
                        <TableCell className="text-[10px] font-medium text-gray-900 px-4 py-2">
                          {role.id}
                        </TableCell>
                        <TableCell className="text-xs font-medium text-gray-900 px-4 py-2">{role.name}</TableCell>
                        <TableCell className="text-[10px] text-gray-600 px-4 py-2">
                          <Badge className="text-[10px] font-medium bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                            {role.users} Users
                          </Badge>
                        </TableCell>
                        <TableCell className="text-[10px] text-gray-600 px-4 py-2">
                          <div className="flex flex-wrap gap-1.5">
                            {role.permissions.length === 0 ? (
                              <Badge className="text-[10px] font-medium bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                                No permissions
                              </Badge>
                            ) : (
                              role.permissions.map((permission) => (
                                <Badge
                                  key={`${role.id}-${permission}`}
                                  className="text-[10px] font-medium bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full"
                                >
                                  {permission}
                                </Badge>
                              ))
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-[10px] text-gray-600 px-4 py-2 text-right">
                          {role.updatedOn ? new Date(role.updatedOn).toLocaleDateString() : "—"}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

