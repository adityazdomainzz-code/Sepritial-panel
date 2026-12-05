const c = (v) => `rgb(var(--${v}) / <alpha-value>)`;
/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { bg: c("bg"), sidebar: c("sidebar"), card: c("card"), elevated: c("elevated"), line: c("line"),
        primary: c("primary"), success: c("success"), danger: c("danger"), warning: c("warning"), fg: c("fg"), muted: c("muted") },
      fontFamily: { sans: ['"Geist Variable"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"Geist Mono Variable"', "ui-monospace", "SFMono-Regular", "monospace"] },
      borderRadius: { xl: "0.875rem", "2xl": "1.125rem" },
      boxShadow: { card: "0 1px 0 0 rgb(255 255 255 / 0.03) inset, 0 1px 2px 0 rgb(0 0 0 / 0.25)",
        pop: "0 12px 40px -8px rgb(0 0 0 / 0.55)" },
      keyframes: { "fade-in": { from: { opacity: 0, transform: "translateY(4px)" }, to: { opacity: 1, transform: "none" } },
        pulse2: { "0%,100%": { opacity: 1 }, "50%": { opacity: 0.35 } } },
      animation: { "fade-in": "fade-in .25s ease-out both", pulse2: "pulse2 1.6s ease-in-out infinite" },
    },
  },
  plugins: [],
};
