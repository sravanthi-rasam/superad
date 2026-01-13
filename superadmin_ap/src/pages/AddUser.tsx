import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, CheckCircle, Loader2, Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { createSuperAdminUser, fetchSuperAdminRoleOptions } from "@/features/roles-users/api";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface UserFormState {
  name: string;
  email: string;
  mobile: string;
  role: string;
  status: "Active" | "Inactive";
}

export function AddUser() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [formState, setFormState] = useState<UserFormState>({
    name: "",
    email: "",
    mobile: "",
    role: "",
    status: "Active",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [roleOptions, setRoleOptions] = useState<Array<{ id: string; name: string }>>([]);
  const [isLoadingRoles, setIsLoadingRoles] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showLoginDetails, setShowLoginDetails] = useState(false);
  const [loginCredentials, setLoginCredentials] = useState<{ username: string; password: string } | null>(null);

  useEffect(() => {
    const loadRoles = async () => {
      try {
        setIsLoadingRoles(true);
        const response = await fetchSuperAdminRoleOptions();
        setRoleOptions(response.roles || []);
      } catch (error: any) {
        toast({
          title: "Failed to load roles",
          description: error?.message || "Please refresh and try again.",
          variant: "destructive",
        });
      } finally {
        setIsLoadingRoles(false);
      }
    };

    loadRoles();
  }, [toast]);

  const handleInputChange = (field: keyof UserFormState, value: string) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formState.name.trim()) newErrors.name = "Name is required";
    if (!formState.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formState.email)) {
      newErrors.email = "Enter a valid email";
    }
    if (!formState.mobile.trim()) {
      newErrors.mobile = "Mobile number is required";
    } else if (!/^\+?[0-9\s-]{8,15}$/.test(formState.mobile)) {
      newErrors.mobile = "Enter a valid mobile number";
    }
    if (!formState.role.trim()) newErrors.role = "Select a role";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const response = await createSuperAdminUser({
        name: formState.name.trim(),
        email: formState.email.trim(),
        phoneNumber: formState.mobile.trim(),
        roleId: formState.role,
        status: formState.status.toLowerCase(),
      });

      // Show login credentials dialog
      if (response?.user?.username && response?.user?.password) {
        setLoginCredentials({
          username: response.user.username,
          password: response.user.password,
        });
        setShowLoginDetails(true);
      } else {
        toast({
          title: "User created",
          description: `${formState.name.trim()} has been added successfully.`,
        });
        navigate("/super-admin?view=roles-users");
      }
    } catch (error: any) {
      toast({
        title: "Failed to create user",
        description: error?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied",
      description: `${label} copied to clipboard`,
    });
  };

  const handleCloseLoginDetails = () => {
    setShowLoginDetails(false);
    setLoginCredentials(null);
    toast({
      title: "User created",
      description: `${formState.name.trim()} has been added successfully.`,
    });
    navigate("/super-admin?view=roles-users");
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
          <h1 className="text-lg font-bold text-gray-900">Add New User</h1>
          <p className="text-[10px] text-gray-600 font-medium mt-1">
            Provide user information and configure access before inviting them
            to the platform.
          </p>
        </div>
      </div>

      <Card className="border border-gray-200 shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold text-gray-900">
            User Information
          </CardTitle>
          <p className="text-[10px] text-gray-600 font-medium">
            Required details to onboard the user.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-medium text-gray-700">
                Full Name <span className="text-red-500">*</span>
              </Label>
              <Input
                value={formState.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                placeholder="Enter full name"
                className="text-[10px] h-8 border-gray-300 placeholder:text-[10px]"
              />
              {errors.name && (
                <p className="text-[10px] text-red-600">{errors.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-medium text-gray-700">
                Email Address <span className="text-red-500">*</span>
              </Label>
              <Input
                value={formState.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                placeholder="name@example.com"
                className="text-[10px] h-8 border-gray-300 placeholder:text-[10px]"
              />
              {errors.email && (
                <p className="text-[10px] text-red-600">{errors.email}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-medium text-gray-700">
                Mobile Number <span className="text-red-500">*</span>
              </Label>
              <Input
                value={formState.mobile}
                onChange={(e) => handleInputChange("mobile", e.target.value)}
                placeholder="+91 98765 43210"
                className="text-[10px] h-8 border-gray-300 placeholder:text-[10px]"
              />
              {errors.mobile && (
                <p className="text-[10px] text-red-600">{errors.mobile}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-medium text-gray-700">
                Role <span className="text-red-500">*</span>
              </Label>
              <Select
                value={formState.role}
                onValueChange={(value) => handleInputChange("role", value)}
                disabled={isLoadingRoles || roleOptions.length === 0}
              >
                <SelectTrigger className="text-[10px] h-8 border-gray-300">
                  <SelectValue placeholder={isLoadingRoles ? "Loading roles..." : "Select role"} />
                </SelectTrigger>
                <SelectContent>
                  {isLoadingRoles ? (
                    <SelectItem value="loading" disabled>
                      Loading...
                    </SelectItem>
                  ) : roleOptions.length === 0 ? (
                    <SelectItem value="empty" disabled>
                      No roles available
                    </SelectItem>
                  ) : (
                    roleOptions.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {role.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              {errors.role && (
                <p className="text-[10px] text-red-600">{errors.role}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-medium text-gray-700">
                Account Status
              </Label>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    value="Active"
                    checked={formState.status === "Active"}
                    onChange={(e) =>
                      handleInputChange("status", e.target.value as "Active")
                    }
                    className="h-3 w-3"
                  />
                  Active
                </label>
                <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    value="Inactive"
                    checked={formState.status === "Inactive"}
                    onChange={(e) =>
                      handleInputChange("status", e.target.value as "Inactive")
                    }
                    className="h-3 w-3"
                  />
                  Inactive
                </label>
              </div>
            </div>
          </div>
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
          {isSubmitting ? "Creating..." : "Create User"}
        </Button>
      </div>

      <Dialog open={showLoginDetails} onOpenChange={setShowLoginDetails}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold text-gray-900">Login Credentials</DialogTitle>
            <DialogDescription className="text-[10px] text-gray-600">
              Save these credentials. The user can use them to login to the platform.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-medium text-gray-700">Username</Label>
              <div className="flex items-center gap-2">
                <Input
                  value={loginCredentials?.username || ""}
                  readOnly
                  className="text-[10px] h-8 border-gray-300 bg-gray-50"
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs h-8 px-3"
                  onClick={() => handleCopyToClipboard(loginCredentials?.username || "", "Username")}
                >
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-medium text-gray-700">Password</Label>
              <div className="flex items-center gap-2">
                <Input
                  type="password"
                  value={loginCredentials?.password || ""}
                  readOnly
                  className="text-[10px] h-8 border-gray-300 bg-gray-50"
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs h-8 px-3"
                  onClick={() => handleCopyToClipboard(loginCredentials?.password || "", "Password")}
                >
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
            </div>
            <div className="pt-2">
              <Button
                onClick={handleCloseLoginDetails}
                className="w-full text-xs h-8 bg-purple-600 hover:bg-purple-700 text-white"
              >
                Done
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

