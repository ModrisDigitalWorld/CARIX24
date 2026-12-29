import type { NextConfig } from "next";
const config: NextConfig = {
  async headers() {
    const origin = process.env.ADMIN_ORIGIN ?? "http://localhost:5174";
    return [
      { source: "/api/v1/admin/:path*", headers: [
        { key: "Access-Control-Allow-Origin", value: origin }, { key: "Access-Control-Allow-Methods", value: "GET,POST,PATCH,DELETE,OPTIONS" },
        { key: "Access-Control-Allow-Headers", value: "Authorization,Content-Type" }, { key: "Vary", value: "Origin" } ] },
      { source: "/:path*", headers: [
        { key: "X-Content-Type-Options", value: "nosniff" }, { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" } ] }
    ];
  }
};
export default config;
