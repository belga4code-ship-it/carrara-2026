import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: "/catalog", destination: "/catalog.html" }];
  },
  // تحديد المجلد الحالي كجذر لـ Turbopack لمنع الخطأ
  experimental: {
    // تركها فارغة أو ضبط الجذر حسب الحاجة، أو استخدام إعدادات turbopack المباشرة:
  },
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
