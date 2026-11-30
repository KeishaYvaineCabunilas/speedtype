import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        custard: "#FFFDF5",
        butter: "#FFF8DC",
        pudding: "#FACC15",
        caramel: "#5C3A21",
        blush: "#F7B6C2",
      },
      boxShadow: {
        bubbly: "0 5px 0 #5C3A21",
      },
      keyframes: {
        bob: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
      },
      animation: {
        bob: "bob 1.8s ease-in-out infinite",
      },
      fontFamily: {
        mono: ["var(--font-mono)", "monospace"],
        rounded: ["var(--font-rounded)", "ui-rounded", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
