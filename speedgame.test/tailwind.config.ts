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
        "finish-bounce": {
          "0%, 100%": { transform: "scale(1)" },
          "35%": { transform: "scale(1.025) rotate(-1deg)" },
          "70%": { transform: "scale(0.99) rotate(1deg)" },
        },
        confetti: {
          "0%": { transform: "translateY(-5vh) rotate(0deg)", opacity: "1" },
          "100%": { transform: "translateY(110vh) rotate(720deg)", opacity: "0" },
        },
      },
      animation: {
        bob: "bob 1.8s ease-in-out infinite",
        "finish-bounce": "finish-bounce 650ms ease-in-out",
        confetti: "confetti 2.2s ease-in forwards",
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
