import { useState, useEffect } from "react";
import defaultLogo from "@/assets/logo.png";
import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Loader2, Lock } from "lucide-react";
import {
  getCompanyProfile,
  setUserPreference,
} from "@/lib/storage";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  ADMIN_USERNAME,
  getActiveStaffRecord,
  lookupStaffEmail,
} from "@/lib/staffAccounts";

const AUTH_KEY = "authenticated";
const SESSION_EXPIRY_KEY = "sessionExpiry";
const USER_ROLE_KEY = "userRole";
const USER_NAME_KEY = "userName";
const USER_PERMISSIONS_KEY = "userPermissions";
const SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
// Everyone signs in with Firebase Auth; passwords live only in Firebase.
// "ZAIKOENTER" maps to the admin account; staff usernames are looked up in
// staffLogins (see src/lib/staffAccounts.ts).
const ADMIN_EMAIL = "zaikoenter@zaikowholesale.app";

// While a login is running, the session check must not sign the new user out
// (Firebase signs in a moment before the local session flag is written).
let loginInProgress = false;

export default function Auth() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [company, setCompany] = useState<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadData = async () => {
      const companyData = await getCompanyProfile();
      setCompany(companyData);

      // Check if session is still valid
      const isAuth = await isAuthenticated();
      if (isAuth) {
        // Redirect to the originally intended path or dashboard
        const params = new URLSearchParams(window.location.search);
        const from = params.get("from") || "/";
        navigate(from, { replace: true });
      }
    };
    loadData();
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    loginInProgress = true;
    try {
      const typed = username.trim();
      const email = typed.includes("@")
        ? typed
        : typed.toUpperCase() === ADMIN_USERNAME
          ? ADMIN_EMAIL
          : await lookupStaffEmail(typed);
      if (!email) {
        toast.error("Invalid credentials");
        return;
      }

      let uid: string;
      let isAdmin = false;
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        uid = cred.user.uid;
        const token = await cred.user.getIdTokenResult();
        isAdmin = token.claims.billing === true;
      } catch {
        toast.error("Invalid credentials");
        return;
      }

      if (isAdmin) {
        loginUser("admin", "Admin", []);
        return;
      }

      // Staff: needs an active staff record created by the admin
      const staff = await getActiveStaffRecord(uid);
      if (!staff) {
        await signOut(auth).catch(() => undefined);
        toast.error("This account is not allowed to use the billing app");
        return;
      }
      loginUser("creator", staff.name, staff.permissions || []);
    } catch (error) {
      console.error("Login error:", error);
      toast.error("An error occurred during login");
    } finally {
      loginInProgress = false;
      setLoading(false);
    }
  };

  const loginUser = (role: string, name: string, permissions: string[]) => {
    const expiryTime = Date.now() + SESSION_DURATION;
    localStorage.setItem(AUTH_KEY, "true");
    localStorage.setItem(SESSION_EXPIRY_KEY, expiryTime.toString());
    localStorage.setItem(USER_ROLE_KEY, role);
    localStorage.setItem(USER_NAME_KEY, name);
    localStorage.setItem(USER_PERMISSIONS_KEY, permissions.join(","));
    toast.success(`Welcome back, ${name}!`);
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-accent/20 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Logo/Header */}
        <div className="text-center space-y-2">
          <img
            src={company?.logo || defaultLogo}
            alt="Company Logo"
            className="h-16 md:h-20 mx-auto object-contain mb-4"
          />
          <h1 className="text-3xl md:text-4xl font-bold text-foreground">
            {company?.name || "Invoice Mitra"}
          </h1>
          <p className="text-muted-foreground">Invoice Management System</p>
        </div>

        {/* Login Card */}
        <Card className="shadow-xl">
          <CardHeader className="space-y-1">
            <div className="flex items-center justify-center mb-2">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Lock className="h-6 w-6 text-primary" />
              </div>
            </div>
            <CardTitle className="text-2xl text-center">Welcome Back</CardTitle>
            <CardDescription className="text-center">
              Enter your credentials to access your account
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  type="text"
                  placeholder="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  disabled={loading}
                  autoFocus
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                loading={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>

              {/* <div className="text-center text-sm text-muted-foreground bg-muted/50 p-3 rounded-md">
                <p className="font-medium">Admin Credentials:</p>
                <p>Username: <code className="font-mono">admin</code></p>
                <p>Password: <code className="font-mono">123</code></p>
                <p className="mt-2 text-xs opacity-70">Creators can use their own username/password</p>
              </div> */}
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Secure and reliable billing management
        </p>
      </div>
    </div>
  );
}

export const isAuthenticated = async (): Promise<boolean> => {
  // A Firebase sign-in is required: the database only answers signed-in,
  // approved accounts. Old localStorage-only sessions are sent to the login page.
  await auth.authStateReady();
  if (!auth.currentUser) {
    clearLocalSession();
    return false;
  }

  // Check localStorage first (per-device/browser)
  const authStatus = localStorage.getItem(AUTH_KEY);
  const expiryTime = localStorage.getItem(SESSION_EXPIRY_KEY);

  if (authStatus !== "true" || !expiryTime) {
    // No app session on this device (or a login is finishing right now):
    // not signed in to the app, but leave the Firebase sign-in alone.
    if (!loginInProgress) clearLocalSession();
    return false;
  }

  // Check if session has expired (24 hours)
  const now = Date.now();
  const expiry = parseInt(expiryTime, 10);

  if (now > expiry) {
    // Session expired, clear auth
    clearLocalSession();
    if (!loginInProgress) await signOut(auth).catch(() => undefined);
    return false;
  }

  // Staff: their access ends as soon as the admin removes them or changes
  // their password, so re-check the staff record once per app load.
  if (localStorage.getItem(USER_ROLE_KEY) !== "admin") {
    const uid = auth.currentUser.uid;
    if (staffCheck?.uid !== uid) {
      staffCheck = { uid, ok: getActiveStaffRecord(uid).then((r) => !!r) };
    }
    if (!(await staffCheck.ok)) {
      staffCheck = null;
      await logout();
      return false;
    }
  }

  return true;
};

let staffCheck: { uid: string; ok: Promise<boolean> } | null = null;

const clearLocalSession = () => {
  localStorage.removeItem(AUTH_KEY);
  localStorage.removeItem(SESSION_EXPIRY_KEY);
  localStorage.removeItem(USER_ROLE_KEY);
  localStorage.removeItem(USER_NAME_KEY);
  localStorage.removeItem(USER_PERMISSIONS_KEY);
};

export const logout = async (): Promise<void> => {
  // Clear localStorage (per-device/browser)
  clearLocalSession();
  // Also clear Firestore preference for consistency (needs the sign-in, so before signOut)
  await setUserPreference(AUTH_KEY, "false").catch(() => undefined);
  await signOut(auth).catch(() => undefined);
};

export const checkSessionExpiry = (): boolean => {
  const expiryTime = localStorage.getItem(SESSION_EXPIRY_KEY);
  if (!expiryTime) return false;

  const now = Date.now();
  const expiry = parseInt(expiryTime, 10);
  return now <= expiry;
};

export const getCurrentUser = () => {
  return {
    role: localStorage.getItem(USER_ROLE_KEY),
    name: localStorage.getItem(USER_NAME_KEY),
  };
};
