import { Button } from "../components/ui/button";
import { useNavigate } from "react-router-dom";
import { Shield } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center space-y-6">
        <Shield className="h-20 w-20 mx-auto text-primary" />
        <h1 className="text-4xl font-bold text-foreground">Platform Admin Portal</h1>
        <p className="text-xl text-muted-foreground">Manage your B2B and B2C operations</p>
        <Button size="lg" onClick={() => navigate("/super-admin")}>
          Access Super Admin Dashboard
        </Button>
      </div>
    </div>
  );
};

export default Index;
