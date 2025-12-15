"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Navbar } from "@/components/layout/navbar";
import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function AdminDashboardPage() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        router.replace("/auth");
      } else if (user?.role !== "admin") {
        router.replace("/");
      }
    }
  }, [isLoading, isAuthenticated, user, router]);

  if (isLoading || !isAuthenticated || user?.role !== "admin") {
    return null;
  }

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-[var(--foreground)] mb-2">
          Admin Panel
        </h1>
        <p className="text-[var(--muted)] mb-6">
          Manage users, items, and platform settings.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link href="/admin/users">
            <Card className="cursor-pointer hover:border-[var(--primary)] transition-colors">
              <CardHeader>
                <h2 className="text-lg font-semibold">Users</h2>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-[var(--muted)]">
                  View all users, change roles (user/admin), and reset
                  passwords.
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/admin/items">
            <Card className="cursor-pointer hover:border-[var(--primary)] transition-colors">
              <CardHeader>
                <h2 className="text-lg font-semibold">Items</h2>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-[var(--muted)]">
                  Review all reported items and remove inappropriate or spam
                  entries.
                </p>
              </CardContent>
            </Card>
          </Link>
        </div>
      </main>
    </div>
  );
}


