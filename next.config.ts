import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // Allow the dev server to be reached through ngrok tunnels (the subdomain
  // changes each session, so we match the whole ngrok-free.app domain).
  allowedDevOrigins: ["*.ngrok-free.app"],
};

// next-intl auto-detects ./src/i18n/request.ts as the request config.
const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
