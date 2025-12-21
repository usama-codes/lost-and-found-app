"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/ui/toaster";
import { api } from "@/lib/api";

import { Suspense } from "react";

function VerifyEmailPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const { addToast } = useToast();

  const [status, setStatus] = useState<"verifying" | "success" | "error">(
    "verifying"
  );
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const verifyEmail = async () => {
      const token = searchParams.get("token");

      if (!token) {
        setStatus("error");
        setError("Verification token is missing");
        return;
      }

      try {
        const response = await api.get<{
          message: string;
          user: {
            id: string;
            email: string;
            name?: string;
            role: "user" | "admin";
            whatsappNumber?: string;
            whatsappNumberVerified?: boolean;
            emailVerified: boolean;
          };
          token: string;
        }>(`/auth/verify-email?token=${token}`);

        if (response.success && response.data) {
          setStatus("success");
          setMessage(response.data.message);

          // Automatically log the user in
          if (response.data.token && response.data.user) {
            login(response.data.token, response.data.user);
            addToast({
              title: "Email Verified!",
              description:
                "Your account has been verified and you're now signed in.",
              type: "success",
            });

            // Redirect to dashboard after a short delay
            setTimeout(() => {
              router.push("/dashboard");
            }, 2000);
          }
        } else {
          setStatus("error");
          setError(response.error?.message || "Failed to verify email");
        }
      } catch (err) {
        setStatus("error");
        setError("An error occurred while verifying your email");
      }
    };

    verifyEmail();
  }, [searchParams, login, router, addToast]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-br from-[var(--background)] via-[var(--background)] to-[var(--primary)]/10">
      <div className="w-full max-w-md">
        <Card className="animate-slide-up shadow-xl">
          <CardHeader>
            <h2 className="text-2xl font-bold text-center text-[var(--foreground)]">
              Email Verification
            </h2>
          </CardHeader>
          <CardContent>
            {status === "verifying" && (
              <div className="text-center py-8">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/20 mb-4 animate-pulse">
                  <svg
                    className="w-8 h-8 text-blue-600 dark:text-blue-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <p className="text-[var(--muted)]">Verifying your email...</p>
              </div>
            )}

            {status === "success" && (
              <div className="text-center py-8">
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
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-[var(--foreground)] mb-2">
                  Email Verified!
                </h3>
                <p className="text-[var(--muted)] mb-6">{message}</p>
                <p className="text-sm text-[var(--muted)]">
                  Redirecting to dashboard...
                </p>
              </div>
            )}

            {status === "error" && (
              <div className="text-center py-8">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/20 mb-4">
                  <svg
                    className="w-8 h-8 text-red-600 dark:text-red-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-[var(--foreground)] mb-2">
                  Verification Failed
                </h3>
                <p className="text-[var(--muted)] mb-6">{error}</p>
                <div className="space-y-2">
                  <Button
                    onClick={() => router.push("/auth?mode=signup")}
                    className="w-full"
                  >
                    Sign Up Again
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => router.push("/auth?mode=login")}
                    className="w-full"
                  >
                    Back to Sign In
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div />}>
      <VerifyEmailPageContent />
    </Suspense>
  );
}
