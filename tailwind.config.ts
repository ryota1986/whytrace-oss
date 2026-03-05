import type { Config } from 'tailwindcss'

const config = {
  darkMode: ["class"],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  safelist: [
    // 4M Framework colors (blue, orange, green, purple)
    'border-blue-500', 'bg-blue-50', 'bg-blue-100', 'text-blue-600', 'text-blue-800',
    'border-orange-500', 'bg-orange-50', 'bg-orange-100', 'text-orange-600', 'text-orange-800',
    'border-green-500', 'bg-green-50', 'bg-green-100', 'text-green-600', 'text-green-800',
    'border-purple-500', 'bg-purple-50', 'bg-purple-100', 'text-purple-600', 'text-purple-800',
    // 5M1E additional colors (yellow, teal)
    'border-yellow-500', 'bg-yellow-50', 'bg-yellow-100', 'text-yellow-600', 'text-yellow-800',
    'border-teal-500', 'bg-teal-50', 'bg-teal-100', 'text-teal-600', 'text-teal-800',
    // SHELL Framework colors (slate, stone, violet, cyan, pink)
    'border-slate-500', 'bg-slate-50', 'bg-slate-100', 'text-slate-600', 'text-slate-800',
    'border-stone-500', 'bg-stone-50', 'bg-stone-100', 'text-stone-600', 'text-stone-800',
    'border-violet-500', 'bg-violet-50', 'bg-violet-100', 'text-violet-600', 'text-violet-800',
    'border-cyan-500', 'bg-cyan-50', 'bg-cyan-100', 'text-cyan-600', 'text-cyan-800',
    'border-pink-500', 'bg-pink-50', 'bg-pink-100', 'text-pink-600', 'text-pink-800',
    // 4P Framework colors (emerald, amber, sky, rose)
    'border-emerald-500', 'bg-emerald-50', 'bg-emerald-100', 'text-emerald-600', 'text-emerald-800',
    'border-amber-500', 'bg-amber-50', 'bg-amber-100', 'text-amber-600', 'text-amber-800',
    'border-sky-500', 'bg-sky-50', 'bg-sky-100', 'text-sky-600', 'text-sky-800',
    'border-rose-500', 'bg-rose-50', 'bg-rose-100', 'text-rose-600', 'text-rose-800',
    // SRE Framework colors (indigo, fuchsia, lime, neutral)
    'border-indigo-500', 'bg-indigo-50', 'bg-indigo-100', 'text-indigo-600', 'text-indigo-800',
    'border-fuchsia-500', 'bg-fuchsia-50', 'bg-fuchsia-100', 'text-fuchsia-600', 'text-fuchsia-800',
    'border-lime-500', 'bg-lime-50', 'bg-lime-100', 'text-lime-600', 'text-lime-800',
    'border-neutral-500', 'bg-neutral-50', 'bg-neutral-100', 'text-neutral-600', 'text-neutral-800',
    // General Framework colors (gray, red)
    'border-gray-500', 'bg-gray-50', 'bg-gray-100', 'text-gray-600', 'text-gray-800',
    'border-red-500', 'bg-red-50', 'bg-red-100', 'text-red-600', 'text-red-800',
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        neutral: {
          0: '#FFFFFF',
          100: '#F7F8F9',
          200: '#F1F2F4',
          300: '#DCDFE4',
          400: '#B3B9C4',
          500: '#8590A2',
          600: '#626F86',
          700: '#44546F',
          800: '#2C3E5D',
          900: '#172B4D',
        },
        blue: {
          50: '#E9F2FF',
          100: '#CCE0FF',
          600: '#0C66E4',
          700: '#0055CC',
          900: '#09326C',
        },
        red: {
          50: '#FFEBE6',
          100: '#FFD5CC',
          600: '#E34935',
          700: '#C73028',
          800: '#AE2918',
        },
        green: {
          50: '#DFFCF0',
          100: '#BAF3DB',
          700: '#1F845A',
        },
        yellow: {
          50: '#FFF7D6',
          400: '#F5CD47',
          700: '#7F5F01',
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config

export default config
