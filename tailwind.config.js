/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        page: "#0d0d0d",
        surface: "#1a1a19",
        surface2: "#232322",
        ink: "#ffffff",
        sub: "#c3c2b7",
        muted: "#898781",
        line: "#2c2c2a",
        baseline: "#383835",
        accent: "#3987e5",
        accentsoft: "#86b6ef",
      },
      fontFamily: {
        sans: ["system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
    },
  },
  plugins: [],
};
