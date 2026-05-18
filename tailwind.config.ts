import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#fffbeb",
          100: "#fef3c7",
          200: "#fde68a",
          300: "#fcd34d",
          400: "#fbbf24",
          500: "#f59e0b",
          600: "#d97706",
          700: "#b45309",
          800: "#92400e",
          900: "#78350f",
        },
        navy: {
          50: "#f1f5fb",
          100: "#dde6f3",
          200: "#bccde7",
          300: "#8eaad5",
          400: "#5f81bb",
          500: "#3f63a3",
          600: "#314f87",
          700: "#28406d",
          800: "#22365a",
          900: "#0f1f3a",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(15,31,58,0.04), 0 4px 12px rgba(15,31,58,0.06)",
        soft: "0 1px 3px rgba(15,31,58,0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
