import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { KeyRound, ArrowLeft, CheckCircle } from "lucide-react";

export default function ForgotPassword() {
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setResetToken(data.token);
      setStep("reset");
      toast({ title: "Reset token generated", description: "Use the token below to reset your password." });
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Email not found.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newPassword) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reset failed");
      setStep("done");
      toast({ title: "Password reset!", description: "You can now sign in with your new password." });
    } catch (err: any) {
      toast({ title: "Reset failed", description: err.message || "Invalid or expired token.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 min-h-[80vh]">
      <div className="w-full max-w-md bg-card border border-border/50 rounded-2xl shadow-2xl overflow-hidden">
        <div className="p-8">
          <div className="flex justify-center mb-6">
            <div className="h-14 w-14 bg-primary/10 rounded-2xl flex items-center justify-center border border-primary/20">
              <KeyRound className="h-7 w-7 text-primary" />
            </div>
          </div>

          {step === "request" && (
            <>
              <div className="text-center mb-8">
                <h1 className="text-2xl font-bold">Forgot Password?</h1>
                <p className="text-sm text-muted-foreground mt-2">Enter your email and we'll generate a reset token for you.</p>
              </div>
              <form onSubmit={handleRequest} className="space-y-4">
                <div>
                  <label className="text-sm font-medium block mb-2">Email Address</label>
                  <Input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-12"
                    required
                  />
                </div>
                <Button type="submit" className="w-full h-12 font-bold" disabled={loading}>
                  {loading ? "Generating token..." : "Generate Reset Token"}
                </Button>
              </form>
            </>
          )}

          {step === "reset" && (
            <>
              <div className="text-center mb-6">
                <h1 className="text-2xl font-bold">Reset Password</h1>
                <p className="text-sm text-muted-foreground mt-2">Your reset token has been generated. Copy it below.</p>
              </div>

              <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 mb-6">
                <p className="text-xs font-semibold text-muted-foreground mb-2">Your Reset Token (valid 1 hour):</p>
                <div className="flex items-center gap-2">
                  <code className="text-sm font-mono text-primary flex-1 break-all">{resetToken}</code>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => { navigator.clipboard.writeText(resetToken); toast({ title: "Token copied!" }); }}
                  >
                    Copy
                  </Button>
                </div>
              </div>

              <form onSubmit={handleReset} className="space-y-4">
                <div>
                  <label className="text-sm font-medium block mb-2">Reset Token</label>
                  <Input
                    type="text"
                    placeholder="Paste your token here"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    className="h-12 font-mono text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-2">New Password</label>
                  <Input
                    type="password"
                    placeholder="Minimum 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="h-12"
                    required
                    minLength={6}
                  />
                </div>
                <Button type="submit" className="w-full h-12 font-bold" disabled={loading}>
                  {loading ? "Resetting..." : "Reset Password"}
                </Button>
              </form>
            </>
          )}

          {step === "done" && (
            <div className="text-center py-4">
              <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
              <h2 className="text-xl font-bold mb-2">Password Reset!</h2>
              <p className="text-muted-foreground mb-6">Your password has been updated successfully.</p>
              <Link href="/login">
                <Button className="w-full h-12 font-bold">Sign In Now</Button>
              </Link>
            </div>
          )}
        </div>

        <div className="bg-secondary/30 px-8 py-4 text-center border-t border-border/50">
          <Link href="/login" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
            <ArrowLeft className="h-3 w-3" /> Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
