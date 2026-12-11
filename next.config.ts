import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // libSQL 原生依赖在服务端运行，避免被打包进客户端 bundle
  serverExternalPackages: ["@libsql/client"],
};

export default nextConfig;
