import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { fontFamily: { sans: ['"Times New Roman"', "Times", "serif"], serif: ['"Times New Roman"', "Times", "serif"] }, colors: { brand: { DEFAULT: "#16a34a", dark: "#166534", light: "#dcfce7" }, ink: "#1f2328" } } }
} satisfies Config;
