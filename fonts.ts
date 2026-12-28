import localFont from "next/font/local";

// Fonts live in the project, so builds never depend on Google's servers.
export const poppins = localFont({
  src: [
    { path: "./app/fonts/poppins-latin-300-normal.woff2", weight: "300", style: "normal" },
    { path: "./app/fonts/poppins-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./app/fonts/poppins-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./app/fonts/poppins-latin-500-italic.woff2", weight: "500", style: "italic" },
    { path: "./app/fonts/poppins-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./app/fonts/poppins-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  variable: "--font-poppins",
});

export const montserrat = localFont({
  src: [
    { path: "./app/fonts/montserrat-latin-300-normal.woff2", weight: "300", style: "normal" },
    { path: "./app/fonts/montserrat-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
  preload: false,
});

// The lettering inside the award laurels
export const bellefair = localFont({ src: "./app/fonts/bellefair-latin-400-normal.woff2", display: "swap", preload: false });

// Script lettering, used only for "endless stories." on the careers page.
export const fortune = localFont({
  src: "./app/fonts/Daughter_of_Fortune.ttf",
  display: "swap",
  preload: false,
});
