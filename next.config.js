// A9: headers de segurança. A CSP aplicada só tem diretivas que não quebram o app;
// a política completa fica em Report-Only até ser validada em produção.
// shortcut: script-src com 'unsafe-inline' (Next sem nonce); trocar por nonce via middleware quando a CSP for aplicada.
const isDev = process.env.NODE_ENV !== "production";
const CSP_ENFORCED = "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'";
const CSP_REPORT_ONLY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:", // imagens por URL livre em publicações e posts
  "font-src 'self' data:",
  `connect-src 'self' https://api.cloudinary.com${isDev ? " ws:" : ""}`,
  "frame-src 'none'",
  CSP_ENFORCED,
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy",             value: CSP_ENFORCED },
  { key: "Content-Security-Policy-Report-Only", value: CSP_REPORT_ONLY },
  { key: "Strict-Transport-Security",           value: "max-age=63072000; includeSubDomains" },
  { key: "X-Frame-Options",                     value: "DENY" },
  { key: "X-Content-Type-Options",              value: "nosniff" },
  { key: "Referrer-Policy",                     value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy",                  value: "camera=(), microphone=(), geolocation=()" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  typedRoutes: true,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  turbopack: {},
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "unsplash.com" },
      { protocol: "https", hostname: "*.githubusercontent.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "*.googleusercontent.com" },
      { protocol: "https", hostname: "encrypted-tbn0.gstatic.com" },
      { protocol: "https", hostname: "*.gstatic.com" },
      { protocol: "https", hostname: "*.cloudinary.com" },
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "i.imgur.com" },
      { protocol: "https", hostname: "imgur.com" },
    ],
  },
  async rewrites() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3334";
    return [
      {
        source: "/api/:path*",
        destination: `${apiUrl}/:path*`, // Proxy para o backend
      },
    ];
  },
};

module.exports = nextConfig;