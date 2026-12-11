// Astro config for Katie Ngo's portfolio (HW6)
import { defineConfig } from "astro/config";

export default defineConfig({
  output: "static",
  base: process.env.BASE_PATH || "/",
});
