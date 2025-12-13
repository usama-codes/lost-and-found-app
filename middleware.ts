import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/login",
  },
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/items/report/:path*",
    "/profile/:path*",
    "/leaderboard/:path*",
    "/feedback/:path*",
  ],
};
