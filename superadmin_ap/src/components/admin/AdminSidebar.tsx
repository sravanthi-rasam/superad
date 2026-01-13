import { LayoutDashboard, Users, UserCog, Briefcase, Shield, ChevronLeft, ChevronRight, CreditCard, Settings, UserPlus } from "lucide-react";

interface AdminSidebarProps {
  activeView: string;
  setActiveView: (view: string) => void;
  isSidebarCollapsed: boolean;
  setIsSidebarCollapsed: (collapsed: boolean) => void;
}

const menuItems = [
  { id: "dashboard", label: "DASHBOARD", icon: LayoutDashboard },
  { id: "users", label: "USER MANAGEMENT", icon: Users },
  { id: "roles-users", label: "ROLES & USERS", icon: UserPlus },
];

export function AdminSidebar({ activeView, setActiveView, isSidebarCollapsed, setIsSidebarCollapsed }: AdminSidebarProps) {
  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };

  return (
    <>
      {/* Left Sidebar Navigation - Fixed */}
      <aside className={`${isSidebarCollapsed ? 'w-20' : 'w-64'} fixed left-0 top-16 h-[calc(100vh-4rem)] bg-purple-900 text-white flex-shrink-0 flex flex-col transition-all duration-300 z-40 overflow-hidden`}>
        {/* Navigation Items - Scrollable */}
        <nav className="flex-1 p-4 space-y-2 transition-all duration-300 overflow-y-auto overflow-x-hidden">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                title={isSidebarCollapsed ? item.label : ''}
                className={`w-full flex items-center rounded-lg transition-colors relative group py-3 px-4 ${active
                    ? "bg-purple-700 text-white"
                    : "text-purple-200 hover:bg-purple-800 hover:text-white"
                  }`}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                {!isSidebarCollapsed && (
                  <span className="ml-3 font-medium text-xs whitespace-nowrap">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Toggle Button - Positioned on the border line */}
      <button
        onClick={toggleSidebar}
        className={`fixed top-[calc(50%+2rem)] -translate-y-1/2 z-50 w-8 h-8 bg-purple-900 border-2 border-purple-700 rounded-full flex items-center justify-center text-white hover:bg-purple-800 transition-all duration-300 shadow-lg ${isSidebarCollapsed ? 'left-20 -translate-x-1/2' : 'left-64 -translate-x-1/2'
          }`}
        aria-label={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {isSidebarCollapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronLeft className="h-4 w-4" />
        )}
      </button>
    </>
  );
}
