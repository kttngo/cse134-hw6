// Projects collection: one Markdown file per project in src/content/projects/
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const projects = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/projects" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(), // one or two sentences for the index card
    role: z.string(),
    stack: z.array(z.string()),
    timeline: z.string(),
    image: z.string().optional(), // path inside public/, e.g. "images/manta.png"
    imageAlt: z.string().optional(),
    imageWidth: z.number().optional(),
    imageHeight: z.number().optional(),
    repo: z.url().optional(),
    featured: z.boolean().default(false), // also shown on the home page
    order: z.number().default(100), // lower numbers are listed first
  }),
});

export const collections = { projects };
