"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Navbar } from "@/components/layout/navbar";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/ui/toaster";
import { api } from "@/lib/api";

export default function ProfilePage() {
  const router = useRouter();
  const { user, token, isLoading, isAuthenticated, updateUser } = useAuth();
  const { addToast } = useToast();

  const [name, setName] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/auth");
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setWhatsappNumber(user.whatsappNumber || "");
    }
  }, [user]);

  const hasChanges =
    name !== (user?.name || "") ||
    whatsappNumber !== (user?.whatsappNumber || "");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token) return;

    setSaving(true);

    const response = await api.patch<{
      user: {
        id: string;
        email: string;
        name?: string;
        role: "user" | "admin";
        whatsappNumber?: string;
      };
    }>("/auth/me", { name, whatsappNumber }, token);

    setSaving(false);

    if (response.success && response.data) {
      updateUser(response.data.user);
      addToast({
        title: "Profile Updated",
        description: "Your profile has been saved",
        type: "success",
      });
      // If phone number changed, we no longer manage OTP state here
      // (phone verification flow is handled separately).
    } else {
      addToast({
        title: "Error",
        description: response.error?.message || "Failed to update profile",
        type: "error",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background)]">
        <div className="animate-pulse text-[var(--text-secondary)]">
          Loading...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Navbar />

      <main className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Profile Settings
          </h1>
          <p className="text-[var(--text-secondary)] mt-1">
            Manage your account information
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <Card>
            <CardHeader>
              <h2 className="font-semibold">Personal Information</h2>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Email (read-only) */}
              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                  Email
                </label>
                <div className="px-4 py-2.5 rounded-lg bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--text-secondary)]">
                  {user?.email}
                </div>
                <p className="mt-1.5 text-sm text-[var(--text-tertiary)]">
                  Email cannot be changed
                </p>
              </div>

              {/* Name */}
              <Input
                label="Display Name"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />

              {/* WhatsApp Number */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-[var(--text-primary)]">
                    WhatsApp Number
                  </label>
                </div>
                <Input
                  placeholder="+92 300 1234567 or 03001234567"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  hint="This will be shared when someone correctly answers your security question"
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                isLoading={saving}
                disabled={!hasChanges || saving}
              >
                Save Changes
              </Button>
            </CardContent>
          </Card>
        </form>

        {/* Role Badge */}
        {user?.role === "admin" && (
          <Card className="mt-6">
            <CardContent className="py-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[var(--accent)]/10 text-[var(--accent)] flex items-center justify-center border border-[var(--accent)]/20">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                    />
                  </svg>
                </div>
                <div>
                  <p className="font-medium text-[var(--text-primary)]">
                    Administrator
                  </p>
                  <p className="text-sm text-[var(--text-secondary)]">
                    You have admin privileges
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
