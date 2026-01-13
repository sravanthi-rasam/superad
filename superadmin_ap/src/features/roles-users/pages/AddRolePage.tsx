import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { AddRoleForm } from "@/features/roles-users/forms/AddRoleForm";

export const AddRolePage = () => {
  const navigate = useNavigate();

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

      <AddRoleForm
        onSuccess={() => navigate("/super-admin?view=roles-users")}
        onCancel={() => navigate("/super-admin?view=roles-users")}
      />
    </div>
  );
};

export default AddRolePage;

