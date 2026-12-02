/** @type {import('next').NextConfig} */
// RESTART TRIGGER FOR ARTIFACT ROUTE CATCH-ALL
const nextConfig = {
    async rewrites() {
        const backendUrl = 'http://localhost:3001';
        return [
            {
                source: '/api/:path((?!artifacts).*)',
                destination: `${backendUrl}/api/:path*`
            }
        ]
    }
};

module.exports = nextConfig;
