import "server-only";
/** Address of this website, for links in emails and for Google */
export const address = () => process.env.SITE_URL?.replace(/\/$/, "") || (process.env.NODE_ENV !== "production" ? "http://localhost:3000" : process.env.NEXT_PUBLIC_SITE_ENV === "test" ? "https://test.griffitystudios.com" : "https://www.griffitystudios.com");
