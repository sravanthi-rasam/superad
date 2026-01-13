import { FormEvent, useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface FormErrors {
  username?: string;
  password?: string;
}

const REMEMBER_ME_KEY = "superadmin_login_pref";
const COOLDOWN_AFTER_429_MS = 10000; // 10 seconds cooldown after 429 error

export const LoginForm = () => {
  const navigate = useNavigate();
  const { login, isLoading } = useAuth();
  const { toast } = useToast();
  const isLoginInProgress = useRef(false);
  const last429ErrorTime = useRef(0);

  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(REMEMBER_ME_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as { username?: string; password?: string };
        if (parsed?.username) {
          setFormData({
            username: parsed.username,
            password: parsed.password || "",
          });
          setRememberMe(true);
        }
      }
    } catch (error) {
      console.warn("Failed to parse remember-me data:", error);
    }
  }, []);

  const handleInputChange = (field: "username" | "password", value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const validate = () => {
    const newErrors: FormErrors = {};

    if (!formData.username.trim()) {
      newErrors.username = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.username)) {
      newErrors.username = "Enter a valid email";
    }

    if (!formData.password.trim()) {
      newErrors.password = "Password is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Prevent duplicate calls
    if (isLoginInProgress.current || isLoading) {
      console.log("⏸️ Login already in progress, skipping duplicate call");
      return;
    }

    // Check cooldown after 429 error
    const timeSinceLast429 = Date.now() - last429ErrorTime.current;
    if (timeSinceLast429 < COOLDOWN_AFTER_429_MS) {
      const remainingSeconds = Math.ceil((COOLDOWN_AFTER_429_MS - timeSinceLast429) / 1000);
      toast({
        title: "Please wait",
        description: `Too many login attempts. Please wait ${remainingSeconds} seconds before trying again.`,
        variant: "destructive",
      });
      return;
    }

    if (!validate()) {
      return;
    }

    try {
      isLoginInProgress.current = true;
      const result = await login(formData.username, formData.password);
      
      if (result.success) {
        if (rememberMe) {
          localStorage.setItem(
            REMEMBER_ME_KEY,
            JSON.stringify({ username: formData.username, password: formData.password }),
          );
        } else {
          localStorage.removeItem(REMEMBER_ME_KEY);
        }
        toast({ title: "Login Successful", description: "Welcome back!" });
        navigate("/super-admin");
      } else {
        throw new Error(result.error || "Login failed");
      }
    } catch (error: any) {
      // Handle 429 errors specifically
      if (error?.response?.status === 429 || error?.message?.includes('Too many') || error?.message?.includes('429')) {
        last429ErrorTime.current = Date.now();
        toast({
          title: "Too many requests",
          description: "Please wait 10 seconds before trying again.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Login Failed",
          description: error?.message || "Invalid credentials. Please try again.",
          variant: "destructive",
        });
      }
    } finally {
      isLoginInProgress.current = false;
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-sm mx-auto w-full">
      <div className="space-y-2">
        <Label htmlFor="username" className="text-sm font-medium text-gray-700">
          Email Address
        </Label>
        <Input
          id="username"
          type="email"
          placeholder="superadmin@exe.in"
          value={formData.username}
          onChange={(e) => handleInputChange("username", e.target.value)}
          className="h-10"
          disabled={isLoading}
        />
        {errors.username && <p className="text-xs text-red-500">{errors.username}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password" className="text-sm font-medium text-gray-700">
          Password
        </Label>
        <Input
          id="password"
          type="password"
          placeholder="••••••••"
          value={formData.password}
          onChange={(e) => handleInputChange("password", e.target.value)}
          className="h-10"
          disabled={isLoading}
        />
        {errors.password && <p className="text-xs text-red-500">{errors.password}</p>}
      </div>

      <div className="flex items-center justify-between text-sm">
        <label className="flex items-center gap-2 text-gray-700">
          <Checkbox
            id="remember"
            checked={rememberMe}
            onCheckedChange={(checked) => {
              const isChecked = Boolean(checked);
              setRememberMe(isChecked);
              if (!isChecked) {
                localStorage.removeItem(REMEMBER_ME_KEY);
              }
            }}
          />
          Remember me
        </label>
        <span className="text-gray-400 text-xs">Super Admin</span>
      </div>

      <Button
        type="submit"
        className="w-full h-10 bg-purple-900 hover:bg-purple-800 text-white"
        disabled={isLoading || isLoginInProgress.current || (Date.now() - last429ErrorTime.current < COOLDOWN_AFTER_429_MS)}
      >
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Signing in...
          </>
        ) : (
          "Sign In"
        )}
      </Button>
    </form>
  );
};

