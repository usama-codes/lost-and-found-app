"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { Navbar } from "@/components/layout/navbar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toaster";

interface AdminUser {
  _id: string;
  email: string;
  name?: string;
  role: "user" | "admin";
  whatsappNumber?: string;
  createdAt: string;
}

export default function AdminUsersPage() {
  const { user, token, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [passwordEdits, setPasswordEdits] = useState<Record<string, string>>(
    {}
  );
  const { addToast } = useToast();

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        router.replace("/auth");
      } else if (user?.role !== "admin") {
        router.replace("/");
      }
    }
  }, [isLoading, isAuthenticated, user, router]);

  useEffect(() => {
    const loadUsers = async () => {
      if (!token || !isAuthenticated || user?.role !== "admin") return;
      const res = await api.get<{ users: AdminUser[] }>("/admin/users", token);
      if (res.success && res.data) {
        setUsers(res.data.users);
      }
      setLoading(false);
    };
    loadUsers();
  }, [token, isAuthenticated, user]);

  const handleRoleChange = async (userId: string, role: "user" | "admin") => {
    if (!token) return;
    const res = await api.patch<{ user: AdminUser }>(
      "/admin/users",
      { userId, role },
      token
    );
    if (res.success && res.data) {
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, role } : u))
      );
      addToast({
        title: "Role updated",
        description: `${res.data.user.email} is now ${role}`,
        type: "success",
      });
    } else if (res.error?.message) {
      addToast({
        title: "Failed to update role",
        description: res.error.message,
        type: "error",
      });
    }
  };

  const handlePasswordChange = (userId: string, value: string) => {
    setPasswordEdits((prev) => ({ ...prev, [userId]: value }));
  };

  const handlePasswordSave = async (userId: string) => {
    if (!token) return;
    const newPassword = passwordEdits[userId];
    if (!newPassword || newPassword.length < 6) {
      addToast({
        title: "Password too short",
        description: "Use at least 6 characters to reset a password.",
        type: "error",
      });
      return;
    }
    const res = await api.patch<{ user: AdminUser }>(
      "/admin/users",
      { userId, newPassword },
      token
    );
    if (res.success) {
      setPasswordEdits((prev) => ({ ...prev, [userId]: "" }));
      addToast({
        title: "Password reset",
        description: "A new password has been set for this user.",
        type: "success",
      });
    } else if (res.error?.message) {
      addToast({
        title: "Could not reset password",
        description: res.error.message,
        type: "error",
      });
    }
  };

  if (isLoading || !isAuthenticated || user?.role !== "admin") {
    return null;
  }

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-[var(--foreground)] mb-4">
          Manage Users
        </h1>
        <Card>
          <CardHeader>
            <p className="text-sm text-[var(--muted)]">
              View all accounts, change roles, and reset passwords.
            </p>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="py-8 text-center text-[var(--muted)]">
                Loading users...
              </div>
            ) : users.length === 0 ? (
              <div className="py-8 text-center text-[var(--muted)]">
                No users found.
              </div>
            ) : (
              <div className="space-y-4">
                {users.map((u) => (
                  <div
                    key={u._id}
                    className="border border-[var(--card-border)] rounded-lg p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                  >
                    <div>
                      <p className="font-semibold text-[var(--foreground)]">
                        {u.name || u.email}
                      </p>
                      <p className="text-sm text-[var(--muted)]">{u.email}</p>
                      <p className="text-xs text-[var(--muted)] mt-1">
                        Joined: {new Date(u.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex flex-col gap-3 md:w-1/2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-[var(--muted)]">
                          Role:
                        </span>
                        <select
                          value={u.role}
                          onChange={(e) =>
                            handleRoleChange(
                              u._id,
                              e.target.value as "user" | "admin"
                            )
                          }
                          className="border border-[var(--card-border)] rounded px-3 py-2 bg-[var(--card)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-light)]"
                        >
                          <option value="user">User</option>
                          <option value="admin">Admin</option>
                        </select>
                      </div>
                      <div className="flex items-center gap-2">
                        <Input
                          type="password"
                          placeholder="New password"
                          value={passwordEdits[u._id] || ""}
                          onChange={(e) =>
                            handlePasswordChange(u._id, e.target.value)
                          }
                        />
                        <Button
                          size="sm"
                          onClick={() => handlePasswordSave(u._id)}
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
