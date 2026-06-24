import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const projectRoot = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The Gemini SDK is server-only; never bundle it into the client.
  serverExternalPackages: ['@google/genai'],
  // Pin the file-tracing root to this app so a parent-directory lockfile
  // (common on a dev machine) doesn't get mistaken for the workspace root.
  outputFileTracingRoot: projectRoot,
};

export default nextConfig;
