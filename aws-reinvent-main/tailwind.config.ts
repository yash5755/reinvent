import type { Config } from "tailwindcss";

// Theme: Las Vegas neon + New York night + Mysuru palace gold.
const gold = {
  50: "#fff9e6", 100: "#fff0bf", 200: "#ffe38a", 300: "#ffd45c", 400: "#ffc72e",
  500: "#f5a800", 600: "#cc8500", 700: "#a36500", 800: "#7a4a05", 900: "#523207", 950: "#2e1a03",
};
const neon = {
  50: "#fff0f7", 100: "#ffd9ec", 200: "#ffb3d9", 300: "#ff80c0", 400: "#ff4da6",
  500: "#ff1f8e", 600: "#e00a77", 700: "#b00860", 800: "#800848", 900: "#520530", 950: "#2e0219",
};

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#07030d",
        panel: "#10081a",
        line: "#2a1a3d",
        accent: "#ffc72e",
        gold,
        neon,
        palace: "#7a1230",
        cab: "#ffd400",
        sky: { 300: "#67e8f9", 400: "#22d3ee" },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ['"Bebas Neue"', "Impact", "sans-serif"],
        serif: ['"Playfair Display"', "Georgia", "serif"],
      },
      keyframes: {
        marquee: { "0%": { transform: "translateX(0)" }, "100%": { transform: "translateX(-50%)" } },
        flicker: {
          "0%,19%,21%,23%,25%,54%,56%,100%": { opacity: "1" },
          "20%,24%,55%": { opacity: "0.55" },
        },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } },
        bulbs: { "0%,100%": { opacity: "1" }, "50%": { opacity: "0.35" } },
      },
      animation: {
        marquee: "marquee 38s linear infinite",
        flicker: "flicker 5s infinite",
        float: "float 6s ease-in-out infinite",
        bulbs: "bulbs 1.4s steps(2, jump-none) infinite",
      },
    },
  },
  plugins: [],
};
export default config;
