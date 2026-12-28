/** True on your computer and on test.griffitystudios.com. */
export const isTest =
  process.env.NEXT_PUBLIC_SITE_ENV === "test" || process.env.NODE_ENV === "development";

/** Text in [square brackets] is a placeholder: shown while testing, hidden on the live site. */
export const ready = (value?: string) => Boolean(value) && (isTest || !value!.trim().startsWith("["));

export const tel = (phone: string) => `tel:${phone.replace(/\s/g, "")}`;
