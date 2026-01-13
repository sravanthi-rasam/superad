import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { DashboardView } from "@/features/dashboard/components/DashboardView";
import { UserManagementView } from "@/features/users/components/UserManagementView";
import { RolesUsersView } from "@/features/roles-users/components/RolesUsersView";
import { ChevronDown, LogOut, CreditCard } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";

interface SuperAdminProps {
  children?: React.ReactNode;
}

const SuperAdmin = ({ children }: SuperAdminProps = {}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [activeView, setActiveView] = useState("dashboard");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);

  // Handle query params for view
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const view = params.get("view");
    if (view === "services") {
      setActiveView("courses");
      navigate("/super-admin?view=courses", { replace: true });
      return;
    }
    if (view) {
      setActiveView(view);
    }
  }, [location.search, navigate]);

  const handleViewChange = (view: string) => {
    setActiveView(view);

    const currentParams = new URLSearchParams(location.search);
    const currentView = currentParams.get("view");

    if (location.pathname !== "/super-admin" || currentView !== view) {
      navigate(`/super-admin?view=${view}`, {
        replace: location.pathname === "/super-admin" && currentView === view,
      });
    }
  };

  const renderView = () => {
    if (children) return children;

    switch (activeView) {
      case "dashboard":
        return <DashboardView />;
      case "users":
        return <UserManagementView />;
      case "roles-users":
        return <RolesUsersView />;
      default:
        return <DashboardView />;
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 overflow-x-hidden w-full">
      {/* Left Sidebar Navigation - Fixed */}
      <AdminSidebar
        activeView={activeView}
        setActiveView={handleViewChange}
        isSidebarCollapsed={isSidebarCollapsed}
        setIsSidebarCollapsed={setIsSidebarCollapsed}
      />

      {/* Top Header - Fixed */}
      <header className="fixed top-0 left-0 right-0 bg-purple-900 text-white h-16 flex items-center justify-between px-6 flex-shrink-0 z-30 transition-all duration-300">
        {/* Logo and Company Name */}
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-white rounded flex items-center justify-center text-purple-900 font-bold text-sm">
            SA
          </div>
          <span className="text-white font-semibold text-sm">Super Admin Portal</span>
        </div>

        {/* Profile Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-3 outline-none">
            <Avatar className="h-8 w-8">
              <AvatarImage src="https://api.dicebear.com/7.x/avataaars/svg?seed=SuperAdmin" alt="Super Admin" />
              <AvatarFallback className="bg-purple-700 text-white text-xs">SA</AvatarFallback>
            </Avatar>
            <div className="text-left hidden md:block">
              <div className="text-xs font-medium text-white">Super Admin</div>
              <div className="text-[10px] text-purple-200">Admin Portal</div>
            </div>
            <ChevronDown className="h-4 w-4 text-purple-200" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52 bg-white shadow-xl border-border rounded-xl p-2 animate-fade-in">
            <DropdownMenuItem className="cursor-pointer rounded-lg hover:bg-muted transition-colors py-2 text-xs">
              <CreditCard className="mr-3 h-3 w-3" />
              <span className="font-medium">Settings</span>
            </DropdownMenuItem>
            <div className="h-px bg-border my-2"></div>
            <DropdownMenuItem
              className="cursor-pointer rounded-lg hover:bg-destructive/10 text-destructive transition-colors py-2 text-xs"
              onSelect={(event) => {
                event.preventDefault();
                handleLogout();
              }}
            >
              <LogOut className="mr-3 h-3 w-3" />
              <span className="font-medium">Logout</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {/* Main Content Area */}
      <main className={`bg-gray-100 transition-all duration-300 min-h-screen pt-16 overflow-x-hidden ${isSidebarCollapsed ? 'ml-20' : 'ml-64'
        }`}>
        <div className="p-4 w-full max-w-full box-border">
          {renderView()}
        </div>
      </main>
    </div>
  );
};

export default SuperAdmin;
