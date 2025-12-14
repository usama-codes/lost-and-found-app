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
  const [verifying, setVerifying] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/auth");
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setWhatsappNumber(user.whatsappNumber || "");
      setOtpSent(false);
      setOtpCode("");
    }
  }, [user]);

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
    }>(
      "/auth/me",
      { name, whatsappNumber },
      token
    );

    setSaving(false);

    if (response.success && response.data) {
      updateUser(response.data.user);
      addToast({
        title: "Profile Updated",
        description: "Your profile has been saved",
        type: "success",
      });
      // If phone number changed, reset OTP state
      if (response.data.user.whatsappNumber !== user?.whatsappNumber) {
        setOtpSent(false);
        setOtpCode("");
      }
    } else {
      addToast({
        title: "Error",
        description: response.error?.message || "Failed to update profile",
        type: "error",
      });
    }
  };

  const handleSendOTP = async () => {
    if (!token || !whatsappNumber.trim()) {
      addToast({
        title: "Error",
        description: "Please enter a phone number first",
        type: "error",
      });
      return;
    }

    setSendingOtp(true);

    const response = await api.post<{
      message: string;
      phoneNumber: string;
      otp?: string;
    }>(
      "/auth/verify-phone/send-otp",
      { phoneNumber: whatsappNumber },
      token
    );

    setSendingOtp(false);

    if (response.success && response.data) {
      setOtpSent(true);
      addToast({
        title: "Code Sent",
        description: response.data.message,
        type: "success",
      });
    } else {
      addToast({
        title: "Error",
        description: response.error?.message || "Failed to send verification code",
        type: "error",
      });
    }
  };

  const handleVerifyOTP = async () => {
    if (!token || !otpCode.trim()) {
      addToast({
        title: "Error",
        description: "Please enter the verification code",
        type: "error",
      });
      return;
    }

    setVerifying(true);

    const response = await api.post<{
      message: string;
      user: {
        id: string;
        email: string;
        name?: string;
        role: "user" | "admin";
        whatsappNumber?: string;
        whatsappNumberVerified?: boolean;
      };
    }>(
      "/auth/verify-phone/verify-otp",
      { phoneNumber: whatsappNumber, code: otpCode },
      token
    );

    setVerifying(false);

    if (response.success && response.data) {
      updateUser(response.data.user);
      setOtpSent(false);
      setOtpCode("");
      addToast({
        title: "Verified!",
        description: "Your phone number has been verified",
        type: "success",
      });
    } else {
      addToast({
        title: "Error",
        description: response.error?.message || "Invalid verification code",
        type: "error",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-[var(--muted)]">Loading...</div>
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
          <h1 className="text-2xl font-bold text-[var(--foreground)]">
            Profile Settings
          </h1>
          <p className="text-[var(--muted)] mt-1">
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
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  Email
                </label>
                <div className="px-4 py-2.5 rounded-lg bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--muted)]">
                  {user?.email}
                </div>
                <p className="mt-1.5 text-sm text-[var(--muted)]">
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
                  <label className="block text-sm font-medium text-[var(--foreground)]">
                    WhatsApp Number
                  </label>
                  {user?.whatsappNumberVerified && (
                    <span className="text-xs text-green-600 font-medium flex items-center gap-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Verified
                    </span>
                  )}
                </div>
                <Input
                  placeholder="+92 300 1234567 or 03001234567"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  hint="This will be shared when someone correctly answers your security question"
                />
                {whatsappNumber && !user?.whatsappNumberVerified && (
                  <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                    <p className="text-sm text-yellow-800 dark:text-yellow-200 mb-3">
                      Your phone number needs to be verified to ensure others can contact you.
                    </p>
                    {!otpSent ? (
                      <Button
                        type="button"
                        onClick={handleSendOTP}
                        isLoading={sendingOtp}
                        className="w-full"
                      >
                        Send Verification Code
                      </Button>
                    ) : (
                      <div className="space-y-3">
                        <Input
                          placeholder="Enter 6-digit code"
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                          maxLength={6}
                        />
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            onClick={handleVerifyOTP}
                            isLoading={verifying}
                            className="flex-1"
                            disabled={otpCode.length !== 6}
                          >
                            Verify Code
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={handleSendOTP}
                            isLoading={sendingOtp}
                            disabled={sendingOtp}
                          >
                            Resend
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <Button type="submit" className="w-full" isLoading={saving}>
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
                <div className="w-10 h-10 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <div>
                  <p className="font-medium text-[var(--foreground)]">
                    Administrator
                  </p>
                  <p className="text-sm text-[var(--muted)]">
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

