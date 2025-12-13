"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Navbar from "@/components/Navbar";
import { getBadgeColor } from "@/lib/utils";

export default function LeaderboardPage() {
  const { data: session } = useSession();
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const response = await fetch("/api/leaderboard");
      const data = await response.json();

      if (response.ok) {
        setLeaderboard(data);
      }
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) {
      return (
        <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center text-white font-bold shadow-lg">
          🥇
        </div>
      );
    } else if (rank === 2) {
      return (
        <div className="w-10 h-10 bg-gradient-to-br from-gray-300 to-gray-500 rounded-full flex items-center justify-center text-white font-bold shadow-lg">
          🥈
        </div>
      );
    } else if (rank === 3) {
      return (
        <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-orange-600 rounded-full flex items-center justify-center text-white font-bold shadow-lg">
          🥉
        </div>
      );
    } else {
      return (
        <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center text-gray-700 font-bold">
          {rank}
        </div>
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 py-8 text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-gray-600">Loading leaderboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            🏆 Leaderboard
          </h1>
          <p className="text-lg text-gray-600 font-light">
            Top contributors making a difference in our community
          </p>
        </div>

        {/* Top 3 Podium */}
        {leaderboard.length >= 3 && (
          <div className="mb-12">
            <div className="grid grid-cols-3 gap-4 items-end max-w-2xl mx-auto">
              {/* Second Place */}
              <div className="text-center">
                <div className="bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg p-6 shadow-lg border-4 border-gray-300">
                  <div className="flex justify-center mb-3">
                    {getRankIcon(2)}
                  </div>
                  <div
                    className={`text-3xl font-bold mb-2 ${
                      getBadgeColor(leaderboard[1].badge).split(" ")[0]
                    }`}
                  >
                    {leaderboard[1].badge.toUpperCase()}
                  </div>
                  <h3 className="font-bold text-gray-800 text-lg mb-1">
                    {leaderboard[1].name}
                  </h3>
                  <p className="text-2xl font-bold text-gray-700">
                    {leaderboard[1].contributionPoints}
                  </p>
                  <p className="text-sm text-gray-600">points</p>
                </div>
                <div className="bg-gray-300 h-24 mt-4 rounded-t-lg"></div>
              </div>

              {/* First Place */}
              <div className="text-center">
                <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg p-6 shadow-2xl border-4 border-yellow-400 transform scale-110">
                  <div className="flex justify-center mb-3">
                    {getRankIcon(1)}
                  </div>
                  <div
                    className={`text-4xl font-bold mb-2 ${
                      getBadgeColor(leaderboard[0].badge).split(" ")[0]
                    }`}
                  >
                    {leaderboard[0].badge.toUpperCase()}
                  </div>
                  <h3 className="font-bold text-gray-800 text-xl mb-1">
                    {leaderboard[0].name}
                  </h3>
                  <p className="text-3xl font-bold text-yellow-600">
                    {leaderboard[0].contributionPoints}
                  </p>
                  <p className="text-sm text-gray-600">points</p>
                </div>
                <div className="bg-yellow-400 h-32 mt-4 rounded-t-lg"></div>
              </div>

              {/* Third Place */}
              <div className="text-center">
                <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-6 shadow-lg border-4 border-orange-400">
                  <div className="flex justify-center mb-3">
                    {getRankIcon(3)}
                  </div>
                  <div
                    className={`text-3xl font-bold mb-2 ${
                      getBadgeColor(leaderboard[2].badge).split(" ")[0]
                    }`}
                  >
                    {leaderboard[2].badge.toUpperCase()}
                  </div>
                  <h3 className="font-bold text-gray-800 text-lg mb-1">
                    {leaderboard[2].name}
                  </h3>
                  <p className="text-2xl font-bold text-orange-600">
                    {leaderboard[2].contributionPoints}
                  </p>
                  <p className="text-sm text-gray-600">points</p>
                </div>
                <div className="bg-orange-400 h-20 mt-4 rounded-t-lg"></div>
              </div>
            </div>
          </div>
        )}

        {/* Full Leaderboard Table */}
        <div className="card overflow-hidden p-0">
          <div className="bg-primary px-8 py-6">
            <h2 className="text-2xl font-bold text-white">All Contributors</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b-2 border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Rank
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contributor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Badge
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Points
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Items
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Matches
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {leaderboard.map((user, index) => {
                  const isCurrentUser =
                    session && (session.user as any).id === user._id;
                  return (
                    <tr
                      key={user._id}
                      className={`hover:bg-gray-50 transition-colors ${
                        isCurrentUser ? "bg-primary-50" : ""
                      }`}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {getRankIcon(index + 1)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {user.name}
                              {isCurrentUser && (
                                <span className="ml-2 px-2 py-1 text-xs bg-primary-100 text-primary rounded">
                                  You
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            user.badge === "gold"
                              ? "bg-yellow-100 text-yellow-800"
                              : user.badge === "silver"
                              ? "bg-gray-100 text-gray-800"
                              : "bg-orange-100 text-orange-800"
                          }`}
                        >
                          {user.badge.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-bold text-gray-900">
                          {user.contributionPoints}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {user.itemsReported}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {user.successfulMatches}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {leaderboard.length === 0 && (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <p className="text-gray-600">No contributors yet. Be the first!</p>
          </div>
        )}
      </div>
    </div>
  );
}
