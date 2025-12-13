"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Navbar from "@/components/Navbar";
import BadgeDisplay from "@/components/BadgeDisplay";
import ItemCard from "@/components/ItemCard";

export default function ProfilePage() {
  const { data: session } = useSession();
  const [userStats, setUserStats] = useState<any>(null);
  const [userItems, setUserItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"items" | "stats">("stats");

  useEffect(() => {
    if (session) {
      fetchUserData();
    }
  }, [session]);

  const fetchUserData = async () => {
    try {
      const [statsResponse, itemsResponse] = await Promise.all([
        fetch("/api/users/me"),
        fetch("/api/users/me/items"),
      ]);

      const statsData = await statsResponse.json();
      const itemsData = await itemsResponse.json();

      if (statsResponse.ok) {
        setUserStats(statsData);
      }
      if (itemsResponse.ok) {
        setUserItems(itemsData);
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 py-8 text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!userStats) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 py-8 text-center">
          <p className="text-gray-600">Failed to load profile</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-3">My Profile</h1>
        <p className="text-lg text-gray-600 mb-10 font-light">
          Manage your account and view your contributions
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* User Info Card */}
          <div className="lg:col-span-1">
            <div className="card">
              <div className="text-center mb-6">
                <BadgeDisplay
                  badge={userStats.badge}
                  points={userStats.contributionPoints}
                  size="large"
                />
              </div>

              <div className="border-t pt-4 space-y-3">
                <div>
                  <span className="text-sm font-semibold text-gray-700">
                    Name:
                  </span>
                  <p className="text-gray-900">{userStats.name}</p>
                </div>
                <div>
                  <span className="text-sm font-semibold text-gray-700">
                    Email:
                  </span>
                  <p className="text-gray-900 text-sm">{userStats.email}</p>
                </div>
                <div>
                  <span className="text-sm font-semibold text-gray-700">
                    WhatsApp:
                  </span>
                  <p className="text-gray-900">{userStats.whatsappNumber}</p>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t">
                <h3 className="font-semibold text-gray-800 mb-3">
                  Badge Progression
                </h3>
                <div className="space-y-2">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-orange-600 font-semibold">
                        Bronze
                      </span>
                      <span className="text-gray-500">0-9 pts</span>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-400 font-semibold">
                        Silver
                      </span>
                      <span className="text-gray-500">10-24 pts</span>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-yellow-500 font-semibold">
                        Gold
                      </span>
                      <span className="text-gray-500">25+ pts</span>
                    </div>
                  </div>
                </div>
                {userStats.badge === "bronze" && (
                  <p className="mt-3 text-xs text-gray-600">
                    {10 - userStats.contributionPoints} more points to reach
                    Silver!
                  </p>
                )}
                {userStats.badge === "silver" && (
                  <p className="mt-3 text-xs text-gray-600">
                    {25 - userStats.contributionPoints} more points to reach
                    Gold!
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Tabs */}
            <div className="flex gap-4 mb-6">
              <button
                onClick={() => setActiveTab("stats")}
                className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                  activeTab === "stats"
                    ? "bg-primary text-white"
                    : "bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                Statistics
              </button>
              <button
                onClick={() => setActiveTab("items")}
                className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                  activeTab === "items"
                    ? "bg-primary text-white"
                    : "bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                My Items ({userItems.length})
              </button>
            </div>

            {/* Statistics Tab */}
            {activeTab === "stats" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="card">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">
                          Total Items Reported
                        </p>
                        <p className="text-3xl font-bold text-indigo-600">
                          {userStats.itemsReported}
                        </p>
                      </div>
                      <svg
                        className="w-12 h-12 text-primary-200"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                        <path
                          fillRule="evenodd"
                          d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                  </div>

                  <div className="card">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">
                          Successful Matches
                        </p>
                        <p className="text-3xl font-bold text-green-600">
                          {userStats.successfulMatches}
                        </p>
                      </div>
                      <svg
                        className="w-12 h-12 text-green-200"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                  </div>

                  <div className="card">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">
                          Contribution Points
                        </p>
                        <p className="text-3xl font-bold text-purple-600">
                          {userStats.contributionPoints}
                        </p>
                      </div>
                      <svg
                        className="w-12 h-12 text-purple-200"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    </div>
                  </div>

                  <div className="card">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">
                          Current Badge
                        </p>
                        <p
                          className="text-2xl font-bold capitalize"
                          style={{
                            color:
                              userStats.badge === "gold"
                                ? "#EAB308"
                                : userStats.badge === "silver"
                                ? "#9CA3AF"
                                : "#EA580C",
                          }}
                        >
                          {userStats.badge}
                        </p>
                      </div>
                      <svg
                        className="w-12 h-12"
                        style={{
                          color:
                            userStats.badge === "gold"
                              ? "#FEF3C7"
                              : userStats.badge === "silver"
                              ? "#F3F4F6"
                              : "#FFEDD5",
                        }}
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="card">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">
                    How Points Work
                  </h3>
                  <div className="space-y-2 text-sm text-gray-600">
                    <div className="flex items-center">
                      <span className="font-semibold text-green-600 mr-2">
                        +1
                      </span>
                      <span>Report a found item</span>
                    </div>
                    <div className="flex items-center">
                      <span className="font-semibold text-blue-600 mr-2">
                        +0.5
                      </span>
                      <span>Report a lost item</span>
                    </div>
                    <div className="flex items-center">
                      <span className="font-semibold text-purple-600 mr-2">
                        +3
                      </span>
                      <span>
                        Successful match (someone claims your found item)
                      </span>
                    </div>
                    <div className="flex items-center">
                      <span className="font-semibold text-red-600 mr-2">
                        -0.5
                      </span>
                      <span>Wrong verification answer</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Items Tab */}
            {activeTab === "items" && (
              <div>
                {userItems.length === 0 ? (
                  <div className="bg-white rounded-lg shadow-md p-12 text-center">
                    <svg
                      className="mx-auto h-12 w-12 text-gray-400 mb-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                      />
                    </svg>
                    <p className="text-gray-600">
                      You haven't reported any items yet.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {userItems.map((item) => (
                      <ItemCard key={item._id} item={item} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
