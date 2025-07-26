import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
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
        border: "#2C3E50",
        input: "#FF39C5",
        ring: "#FF39C5",
        background: "#FFFFFF",
        foreground: "#1A1A1A",
        primary: {
          DEFAULT: "#FF39C5",
          foreground: "#FFFFFF",
        },
        secondary: {
          DEFAULT: "#EAF0F6",
          foreground: "#1A1A1A",
        },
        destructive: {
          DEFAULT: "#FF6914",
          foreground: "#FFFFFF",
        },
        muted: {
          DEFAULT: "#F5F7FA",
          foreground: "#1A1A1A",
        },
        accent: {
          DEFAULT: "#FF39C5",
          foreground: "#FFFFFF",
        },
        popover: {
          DEFAULT: "#FFFFFF",
          foreground: "#1A1A1A",
        },
        card: {
          DEFAULT: "#FFFFFF",
          foreground: "#1A1A1A",
        },
        therapy: {
          teal: "#40EDD0",
          purple: "#CC5EFF",
          orange: "#FF6914",
          yellow: "#FFFF21",
          green: "#40ff7b",
          blue: "#2C3E50", // Updated to deep blue
          magenta: "#FF39C5", // New vibrant magenta
          lightGray: "#F5F7FA", // New light gray
          softBlue: "#EAF0F6", // New soft blue
          landingYellow: "#FFD60A", // New landing page yellow
          landingGray: "#DDE3E8", // New landing page gray
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)'
      },
      keyframes: {
        'accordion-down': {
          from: {
            height: '0'
          },
          to: {
            height: 'var(--radix-accordion-content-height)'
          }
        },
        'accordion-up': {
          from: {
            height: 'var(--radix-accordion-content-height)'
          },
          to: {
            height: '0'
          }
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        'subtle-float': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-5px)' }
        }
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'fade-in': 'fade-in 0.5s ease-out',
        'subtle-float': 'subtle-float 3s ease-in-out infinite'
      }
    }
  },
  plugins: [tailwindcssAnimate],
} satisfies Config;
