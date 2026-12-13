import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the local review clear; the development badge overlaps mobile navigation.
  devIndicators: false,
  async rewrites() {
    return { beforeFiles: [{ source: "/catalog.html", destination: "/catalog" }] };
  },
  outputFileTracingIncludes: {
    '/catalog': ['./data/catalog-template.html'],
    '/api/catalog/setup': ['./supabase/migrations/*.sql'],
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
