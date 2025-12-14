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

export default function AuthPage() {
  const searchParams = useSearchParams();
  const initialMode = (searchParams.get("mode") === "signup" ? "signup" : "login") as Mode;
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  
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

    // Validate WhatsApp number for signup
    if (mode === "signup" && !whatsappNumber.trim()) {
      setError("WhatsApp number is required for others to contact you");
      return;
    }

    setIsLoading(true);

    const endpoint = mode === "login" ? "/auth/login" : "/auth/signup";
    const body = mode === "login" 
      ? { email, password }
      : { email, password, name, whatsappNumber };

    const response = await api.post<{
      user: {
        id: string;
        email: string;
        name?: string;
        role: "user" | "admin";
        whatsappNumber?: string;
      };
      token: string;
    }>(endpoint, body);

    setIsLoading(false);

    if (!response.success) {
      setError(response.error?.message || "Authentication failed");
      return;
    }

    if (response.data) {
      login(response.data.token, response.data.user);
      addToast({
        title: mode === "login" ? "Welcome back!" : "Account created!",
        description: "You have successfully signed in",
        type: "success",
      });
      router.push("/dashboard");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-br from-[var(--background)] via-[var(--background)] to-[var(--primary)]/10">
      <div className="w-full max-w-md">
        {/* Logo & Title */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[var(--primary)] text-white mb-4">
            <svg
              className="w-8 h-8"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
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
                onClick={() => { setMode("login"); setError(""); }}
                className={`pb-2 px-4 text-lg font-medium border-b-2 transition-colors cursor-pointer ${
                  mode === "login"
                    ? "border-[var(--primary)] text-[var(--primary)]"
                    : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => { setMode("signup"); setError(""); }}
                className={`pb-2 px-4 text-lg font-medium border-b-2 transition-colors cursor-pointer ${
                  mode === "signup"
                    ? "border-[var(--primary)] text-[var(--primary)]"
                    : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
              >
                Sign Up
              </button>
            </div>
          </CardHeader>

          <CardContent>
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
                    placeholder="+92 300 1234567"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    hint="Required - this is how people will contact you about found items"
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
                hint={mode === "signup" ? "Only @student.nust.edu.pk emails are allowed" : undefined}
                required
              />

              <Input
                type="password"
                label="Password"
                placeholder={mode === "signup" ? "Create a password (min 6 characters)" : "Enter your password"}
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
                {mode === "login" ? "Sign In" : "Create Account"}
              </Button>
            </form>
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
