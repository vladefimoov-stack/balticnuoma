// Renders the PNG logo files from the SVGs written by scripts/build-logo.py (run that first):
//   app/apple-icon.png            180 × 180, the mark on a full-bleed amber square (iOS rounds the corners itself)
//   public/brand/logo-email.png   the compact logo for the email header (3× of 166 × 28, on the header colour)
import { readFile } from "node:fs/promises";
import sharp from "sharp";

const root = new URL("..", import.meta.url);
const svg = (name) => readFile(new URL(`public/brand/${name}`, root));

await sharp(await svg("logo-mark.svg"), { density: 300 })
  .resize(180, 180)
  .flatten({ background: "#F2A900" })
  .png()
  .toFile(new URL("app/apple-icon.png", root).pathname);

await sharp(await svg("logo-compact-on-dark.svg"), { density: 300 })
  .resize({ height: 84 })
  .flatten({ background: "#17160F" }) // = the email header (lib/email/templates.tsx → color.header)
  .png()
  .toFile(new URL("public/brand/logo-email.png", root).pathname);

console.log("app/apple-icon.png, public/brand/logo-email.png");
