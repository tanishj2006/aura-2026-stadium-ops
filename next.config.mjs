/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // ── Security ──────────────────────────────────────────────────────────────
  poweredByHeader: false,

  // ── Image optimisation ────────────────────────────────────────────────────
  images: {
    formats: ['image/avif', 'image/webp'],
  },

  // ── SWC compiler ─────────────────────────────────────────────────────────
  // SWC is already the default in Next 14 — just make sure we don't block it.
  // Remove console.log in production (keep warn/error/info).
  compiler: {
    removeConsole:
      process.env.NODE_ENV === 'production' ? { exclude: ['warn', 'error'] } : false,
  },

  // ── Webpack overrides ─────────────────────────────────────────────────────
  webpack(config, { isServer, dev }) {
    // Binary asset loader for Three.js (gltf/hdr/exr files)
    config.module.rules.push({
      test: /\.(glb|gltf|hdr|exr)$/,
      type: 'asset/resource',
    });

    // Prevent Three.js from being bundled into the server chunk —
    // it's a browser-only library and the component is already guarded by
    // `dynamic(..., { ssr: false })`.
    if (isServer) {
      config.externals = [...(config.externals ?? []), 'three'];
    }

    // In production client builds, split Three.js + R3F into their own chunk
    // so the main app JS stays lean and can be cached independently.
    if (!dev && !isServer) {
      config.optimization.splitChunks = {
        ...config.optimization.splitChunks,
        cacheGroups: {
          ...(config.optimization.splitChunks?.cacheGroups ?? {}),
          three: {
            test: /[\\/]node_modules[\\/](three|@react-three)[\\/]/,
            name: 'three-vendor',
            chunks: 'all',
            priority: 30,
            reuseExistingChunk: true,
          },
        },
      };
    }

    return config;
  },
};

export default nextConfig;
