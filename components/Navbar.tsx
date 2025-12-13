"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { getBadgeColor } from "@/lib/utils";

export default function Navbar() {
  const { data: session } = useSession();

  return (
    <nav className="glass sticky top-0 z-50 border-b border-gray-100/50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 text-xl font-bold text-primary hover:text-primary-dark transition-all"
            >
              <svg
                className="w-8 h-8 text-primary"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                  clipRule="evenodd"
                />
              </svg>
              Lost & Found Hub
            </Link>
          </div>

          <div className="flex items-center space-x-4">
            {session ? (
              <>
                <Link
                  href="/dashboard"
                  className="text-gray-600 hover:text-primary hover:bg-green-50 px-3 py-2 rounded-lg text-sm font-medium transition-all"
                >
                  Dashboard
                </Link>
                <Link
                  href="/items"
                  className="text-gray-600 hover:text-primary hover:bg-green-50 px-3 py-2 rounded-lg text-sm font-medium transition-all"
                >
                  Browse Items
                </Link>
                <Link
                  href="/items/report"
                  className="text-white bg-primary hover:bg-primary-dark px-4 py-2 rounded-lg text-sm font-medium transition-all shadow-md hover:shadow-lg"
                >
                  Report Item
                </Link>
                <Link
                  href="/leaderboard"
                  className="text-gray-600 hover:text-primary hover:bg-green-50 px-3 py-2 rounded-lg text-sm font-medium transition-all"
                >
                  Leaderboard
                </Link>
                <Link
                  href="/feedback"
                  className="text-gray-700 hover:text-indigo-600 px-3 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  Feedback
                </Link>
                <Link
                  href="/profile"
                  className={`px-3 py-2 rounded-lg text-sm font-medium border-2 transition-all hover:scale-105 ${getBadgeColor(
                    (session.user as any)?.badge || "bronze"
                  )}`}
                >
                  Profile
                </Link>
                <button
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="text-gray-600 hover:text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg text-sm font-medium transition-all"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-gray-600 hover:text-primary hover:bg-green-50 px-4 py-2 rounded-lg text-sm font-medium transition-all"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="bg-primary text-white hover:bg-primary-dark px-4 py-2 rounded-lg text-sm font-medium transition-all shadow-md hover:shadow-lg"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
