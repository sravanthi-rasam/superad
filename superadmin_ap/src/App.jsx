import { Toaster } from "./components/ui/toaster.jsx";
import { Toaster as Sonner } from "./components/ui/sonner.jsx";
import { TooltipProvider } from "./components/ui/tooltip.jsx";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./hooks/useAuth.jsx";
import { PublicRoute } from "./utils/middleware/authMiddleware.jsx";
import Index from "./pages/Index.jsx";
import SuperAdmin from "./pages/SuperAdmin.tsx";
import { AddUser } from "./pages/AddUser.tsx";
import { AddRole } from "./pages/AddRole.tsx";
import NotFound from "./pages/NotFound.tsx";
import UserDetail from "./pages/UserDetail.tsx";
import LoginPage from "./features/auth/pages/LoginPage.tsx";

const App = () => (
  <AuthProvider>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              <PublicRoute>
                <LoginPage />
              </PublicRoute>
            }
          />
          <Route
            path="/superadmin/login"
            element={
              <PublicRoute>
                <LoginPage />
              </PublicRoute>
            }
          />
          <Route path="/index" element={<Index />} />
          <Route path="/super-admin" element={<SuperAdmin />} />
          <Route path="/super-admin/roles-users/add-user" element={<SuperAdmin><AddUser /></SuperAdmin>} />
          <Route path="/super-admin/roles-users/add-role" element={<SuperAdmin><AddRole /></SuperAdmin>} />
          <Route path="/super-admin/users/:id" element={<SuperAdmin><UserDetail /></SuperAdmin>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </AuthProvider>
);

export default App;

