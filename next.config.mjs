/** @type {import('next').NextConfig} */
const nextConfig = {
  // Transpile Three.js and R3F packages (needed for Next.js App Router)
  transpilePackages: ['three', '@react-three/fiber', '@react-three/drei'],

  // Strict React mode
  reactStrictMode: true,

  // Disable x-powered-by header
  poweredByHeader: false,

  // Optimise images
  images: {
    formats: ['image/avif', 'image/webp'],
  },

  // Compiler optimizations
  compiler: {
    // Remove console.log in production (keep warn/error)
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['warn', 'error'] } : false,
  },

  webpack(config) {
    // Needed for Three.js / GLTFLoader to handle binary files
    config.module.rules.push({
      test: /\.(glb|gltf|hdr|exr)$/,
      type: 'asset/resource',
    });
    return config;
  },
};

export default nextConfig;
