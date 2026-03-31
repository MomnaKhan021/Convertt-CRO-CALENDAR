/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#F7F7F8",
        orange: "#FF4D2D",
        "orange-h": "#E63E1F",
        "orange-s": "rgba(255,77,45,.07)",
        text: "#0F0F0F",
        "text-s": "#52525B",
        "text-m": "#A1A1AA",
        "text-d": "#D4D4D8",
        border: "#E4E4E7",
        "border-l": "#F4F4F5",
        green: "#10B981",
        "green-d": "#059669",
        "green-s": "rgba(16,185,129,.08)",
        red: "#EF4444",
        amber: "#F59E0B",
      },
      borderRadius: {
        r: "16px",
        rs: "12px",
        rx: "8px",
      },
      fontFamily: {
        sans: ["'DM Sans'", "-apple-system", "sans-serif"],
        heading: ["'Space Grotesk'", "sans-serif"],
      },
    },
  },
  plugins: [],
};
