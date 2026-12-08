import { withAuth } from "next-auth/middleware";

export const proxy = withAuth({
  pages: {
    signIn: "/login",
  },
});

export const config = {
  matcher: [
    "/dashboard(.*)",
    "/clients(.*)",
    "/jobs(.*)",
    "/projects(.*)",
    "/assistant(.*)",
    "/materials(.*)",
    "/receipts(.*)",
    "/team(.*)",
    "/estimating(.*)",
    "/quotes(.*)",
    "/payments(.*)",
    "/contracts(.*)",
    "/safety(.*)",
    "/scheduling(.*)",
    "/reports(.*)",
    "/settings(.*)",
  ],
};
