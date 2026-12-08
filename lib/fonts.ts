import { Manrope } from "next/font/google";

/* `latin-ext` is required for Lithuanian: ą č ę ė į š ų ū ž. The logo is SVG outlines — no logo font. */

export const fontSans = Manrope({
  subsets: ["latin", "latin-ext"],
  variable: "--font-manrope",
  display: "swap",
});

export const fontVariables = fontSans.variable;
