import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#0f172a",
        panel: "#111827",
        accent: "#22d3ee",
      },
    },
  },
  plugins: [],
};

export default config;
