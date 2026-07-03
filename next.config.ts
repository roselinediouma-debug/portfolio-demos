import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // alasql embarque des chemins React Native (via son module fs) que le bundler
  // ne sait pas parser. On l'externalise : il est require() au runtime Node,
  // où la branche React Native n'est jamais empruntée.
  serverExternalPackages: ["alasql"],
};

export default nextConfig;
