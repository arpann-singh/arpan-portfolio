import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: [
    '@studio/shared-types',
    '@studio/design-tokens',
    '@studio/validation',
    '@studio/api-client',
    '@studio/shared-config',
  ],
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'i.ibb.co',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'ibb.co',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.ibb.co',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'plus.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'i.scdn.co',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.scdn.co',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.ytimg.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.googleusercontent.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'yt3.ggpht.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.ggpht.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.saavncdn.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'arpan.page',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.arpan.page',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        pathname: '/**',
      },
    ],
  },
  async headers() {
    const contentSecurityPolicy = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://sdk.scdn.co https://www.youtube.com https://s.ytimg.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' https://i.ibb.co https://ibb.co https://*.ibb.co https://images.unsplash.com https://plus.unsplash.com https://*.unsplash.com https://unsplash.com https://i.scdn.co https://*.scdn.co https://i.ytimg.com https://*.ytimg.com https://lh3.googleusercontent.com https://*.googleusercontent.com https://yt3.ggpht.com https://*.ggpht.com https://*.saavncdn.com https://arpan.page https://*.arpan.page data: blob:",
      "font-src 'self' data:",
      "connect-src 'self' https: wss:",
      "media-src 'self' https: data: blob:",
      "frame-src 'self' https://open.spotify.com https://sdk.scdn.co https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com https://www.figma.com",
      "frame-ancestors 'self' https://arpan.page https://www.arpan.page http://localhost:8081 http://localhost:3000 http://127.0.0.1:8081 http://127.0.0.1:3000",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; ');

    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-XSS-Protection', value: '0' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'Content-Security-Policy',
            value: contentSecurityPolicy,
          },
        ],
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/studio-admin',
          destination: '/studio-admin/index.html',
        },
        {
          source: '/studio-admin/',
          destination: '/studio-admin/index.html',
        },
      ],
      fallback: [
        {
          source: '/studio-admin/:path*',
          destination: '/studio-admin/index.html',
        },
      ],
    };
  },
};

export default nextConfig;
