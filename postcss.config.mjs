// Tailwind through PostCSS, so both Turbopack (dev) and webpack (the Hostinger build) use it.
const config = {
  plugins: { "@tailwindcss/postcss": {} },
}

export default config
