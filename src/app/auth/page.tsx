"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/ui/toaster";
import { api } from "@/lib/api";

type Mode = "login" | "signup";

import { Suspense } from "react";

function AuthPageContent() {
  const searchParams = useSearchParams();
  const initialMode = (
    searchParams.get("mode") === "signup" ? "signup" : "login"
  ) as Mode;
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [signupSuccess, setSignupSuccess] = useState(false);
  const [signupEmail, setSignupEmail] = useState("");

  const router = useRouter();
  const { login } = useAuth();
  const { addToast } = useToast();

  // Update mode when URL params change
  useEffect(() => {
    const urlMode = searchParams.get("mode");
    if (urlMode === "signup" || urlMode === "login") {
      setMode(urlMode);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Validate WhatsApp number for registration
    if (mode === "signup" && !whatsappNumber.trim()) {
      setError("WhatsApp number is required for others to contact you");
      return;
    }

    setIsLoading(true);

    try {
      const endpoint = mode === "login" ? "/auth/login" : "/auth/signup";
      const body =
        mode === "login"
          ? { email, password }
          : { email, password, name, whatsappNumber };

      const response = await api.post<{
        user?: {
          id: string;
          email: string;
          name?: string;
          role: "user" | "admin";
          whatsappNumber?: string;
          emailVerified?: boolean;
        };
        token?: string;
        message?: string;
        email?: string;
        emailVerified?: boolean;
      }>(endpoint, body);

      if (!response.success) {
        setError(response.error?.message || "Authentication failed");
        return;
      }

      if (response.data) {
        // Handle registration - show verification message
        // Handle registration - show verification message
        if (mode === "signup") {
          setSignupSuccess(true);
          setSignupEmail(response.data.email || email);
          addToast({
            title: "Email Sent!",
            description: "Please check your email to verify your account.",
            type: "success",
          });
          return;
        }

        // Handle login
        if (response.data.token && response.data.user) {
          login(response.data.token, response.data.user);
          addToast({
            title: "Welcome back!",
            description: "You have been successfully logged in",
            type: "success",
          });
          router.push("/dashboard");
        }
      }
    } catch (error) {
      console.error("Authentication error:", error);
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-br from-[var(--background)] via-[var(--background)] to-[var(--primary)]/10">
      <div className="w-full max-w-md">
        {/* Logo & Title */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[var(--primary)] text-white mb-4 shadow-lg">
            <svg
              className="w-9 h-9"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3.5l7 3.2v4.1c0 4.1-2.9 7.9-7 9.7-4.1-1.8-7-5.6-7-9.7V6.7L12 3.5z" />
              <path d="M9.75 12.25l1.6 1.6 2.9-3.9" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-[var(--foreground)]">
            NUST Lost & Found
          </h1>
          <p className="text-[var(--muted)] mt-2">
            Help reunite lost items with their owners
          </p>
        </div>

        {/* Auth Card */}
        <Card className="animate-slide-up shadow-xl">
          <CardHeader>
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className={`pb-2 px-4 text-lg font-medium border-b-2 transition-colors cursor-pointer ${
                  mode === "login"
                    ? "border-[var(--primary)] text-[var(--primary)]"
                    : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => {
                  setMode("signup");
                  setError("");
                }}
                className={`pb-2 px-4 text-lg font-medium border-b-2 transition-colors cursor-pointer ${
                  mode === "signup"
                    ? "border-[var(--primary)] text-[var(--primary)]"
                    : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
              >
                Register
              </button>
            </div>
          </CardHeader>

          <CardContent>
            {signupSuccess ? (
              <div className="space-y-4 text-center py-4">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/20 mb-4">
                  <svg
                    className="w-8 h-8 text-green-600 dark:text-green-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-[var(--foreground)]">
                  Check Your Email
                </h3>
                <p className="text-[var(--muted)]">
                  We sent a verification link to <strong>{signupEmail}</strong>
                </p>
                <p className="text-sm text-[var(--muted)]">
                  Click the link in the email to verify your account and
                  complete registration.
                </p>
                <div className="pt-4">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSignupSuccess(false);
                      setMode("login");
                    }}
                  >
                    Back to Sign In
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === "signup" && (
                  <>
                    <Input
                      type="text"
                      label="Name"
                      placeholder="Your name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                    <Input
                      type="tel"
                      label="WhatsApp Number *"
                      placeholder="+92 300 1234567 or 03001234567"
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      hint="Required - Pakistani mobile number. Shared with the finder after you register."
                      required
                    />
                  </>
                )}

                <Input
                  type="email"
                  label="University Email"
                  placeholder="yourname@student.nust.edu.pk"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  hint={
                    mode === "signup"
                      ? "Only @student.nust.edu.pk emails are allowed"
                      : undefined
                  }
                  required
                />

                <Input
                  type="password"
                  label="Password"
                  placeholder={
                    mode === "signup"
                      ? "Create a password (min 6 characters)"
                      : "Enter your password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={error}
                  required
                />

                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  isLoading={isLoading}
                >
                  {mode === "login" ? "Sign In" : "Register"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Footer */}
        <p className="text-center text-sm text-[var(--muted)] mt-6">
          National University of Sciences and Technology
        </p>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div />}>
      <AuthPageContent />
    </Suspense>
  );
}
