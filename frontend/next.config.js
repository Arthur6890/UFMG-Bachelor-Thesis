/** @type {import('next').NextConfig} */

const nextConfig = {
	// Fixa a raiz no frontend: o package-lock.json da raiz (Husky) confunde a inferência do Next.
	turbopack: { root: __dirname },
	images: {
		remotePatterns: [
			{
				protocol: 'https',
				hostname: 's3-sa-east-1.amazonaws.com/tcc-ufmg',
				port: '',
				pathname: '/**',
			},
		],
	},
};

module.exports = nextConfig;
