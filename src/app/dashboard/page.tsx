"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Navbar } from "@/components/layout/navbar";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";

interface Item {
  _id: string;
  title: string;
  description: string;
  status: "found" | "claimed" | "returned" | "discarded";
  location: string;
  submissionTime: string;
  originalImages: string[];
  categoryId: {
    _id: string;
    name: string;
  };
}

const statusColors = {
  found: "bg-[var(--info-bg)] text-[var(--info)] border border-[var(--info)]/20",
  claimed: "bg-[var(--warning-bg)] text-[var(--warning)] border border-[var(--warning)]/20",
  returned: "bg-[var(--success-bg)] text-[var(--success)] border border-[var(--success)]/20",
  discarded: "bg-[var(--surface)] text-[var(--text-tertiary)] border border-[var(--border)]",
};

export default function DashboardPage() {
  const { user, token, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/auth");
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    const fetchMyItems = async () => {
      if (!token) return;

      const response = await api.get<{ items: Item[] }>(
        "/items?myItems=true",
        token
      );

      if (response.success && response.data) {
        setItems(response.data.items);
      }

      setLoadingItems(false);
    };

    if (isAuthenticated) {
      fetchMyItems();
    }
  }, [token, isAuthenticated]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background)]">
        <div className="animate-pulse text-[var(--text-secondary)]">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">
              Welcome, {user?.name || user?.email?.split("@")[0]}!
            </h1>
            <p className="text-[var(--text-secondary)] mt-1">
              Manage your reported items
            </p>
          </div>
          <Link href="/items/new" className="mt-4 sm:mt-0">
            <Button>
              <svg
                className="w-5 h-5 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Report Found Item
            </Button>
          </Link>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total Items", value: items.length, color: "text-[var(--primary)]" },
            { label: "Found", value: items.filter((i) => i.status === "found").length, color: "text-blue-600" },
            { label: "Claimed", value: items.filter((i) => i.status === "claimed").length, color: "text-yellow-600" },
            { label: "Returned", value: items.filter((i) => i.status === "returned").length, color: "text-green-600" },
          ].map((stat, index) => (
            <Card key={index}>
              <CardContent className="py-4 text-center">
                <p className={`text-3xl font-bold ${stat.color}`}>{stat.value}</p>
                <p className="text-sm text-[var(--text-secondary)]">{stat.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Items List */}
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">My Reported Items</h2>
          </CardHeader>
          <CardContent>
            {loadingItems ? (
              <div className="text-center py-8 text-[var(--text-secondary)]">
                Loading items...
              </div>
            ) : items.length === 0 ? (
              <div className="text-center py-12">
                <svg
                  className="w-16 h-16 mx-auto text-[var(--text-tertiary)] mb-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                  />
                </svg>
                <h3 className="text-lg font-medium text-[var(--text-primary)] mb-2">
                  No items reported yet
                </h3>
                <p className="text-[var(--text-secondary)] mb-4">
                  Found something on campus? Report it to help reunite it with its owner.
                </p>
                <Link href="/items/new">
                  <Button>Report Your First Item</Button>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[var(--divider)]">
                {items.map((item) => (
                  <Link
                    key={item._id}
                    href={`/items/${item._id}`}
                    className="flex items-center gap-4 py-4 hover:bg-[var(--surface)] -mx-6 px-6 transition-colors"
                  >
                    {/* Image */}
                    <div className="w-16 h-16 rounded-lg bg-[var(--surface)] flex-shrink-0 overflow-hidden">
                      {item.originalImages[0] ? (
                        <img
                          src={item.originalImages[0]}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[var(--text-tertiary)]">
                          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-[var(--text-primary)] truncate">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[var(--text-secondary)] truncate">
                        {item.location}
                      </p>
                      <p className="text-xs text-[var(--text-tertiary)]">
                        {new Date(item.submissionTime).toLocaleDateString()}
                      </p>
                    </div>

                    {/* Status Badge */}
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${statusColors[item.status]}`}
                    >
                      {item.status}
                    </span>

                    {/* Arrow */}
                    <svg
                      className="w-5 h-5 text-[var(--text-tertiary)]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

