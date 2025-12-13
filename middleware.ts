export { default as middleware } from "next-auth/middleware";

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/items/report/:path*',
    '/profile/:path*',
    '/leaderboard/:path*',
    '/feedback/:path*',
  ],
};
