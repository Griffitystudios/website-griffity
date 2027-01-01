// Shared by the server and the forms. Keep this file free of server-only imports.
export const states = ["In use", "In store", "Being repaired", "Lost or gone"] as const;
export type AssetState = (typeof states)[number];
export type AssetMove = "given" | "store" | "repair" | "lost";
export type AssetInput = { name: string; category: string; serial: string; bought: string; /** Only a super admin sends and sees it */ price?: string; note: string; /** Only for a new one */ holder?: string };
export type Asset = { id: number; number: string; name: string; category: string; holder: string; state: AssetState; department: string | null };
export type AssetFull = Asset & { serial: string; bought: string; note: string; since: string; /** In paisa. Null for everyone but super admins. */ price: number | null; link: string; code: string };
export type AssetStep = { id: number; words: string; note: string; by: string; day: string };
/** The squares of a QR code as one path, `size` squares wide */
export type Squares = { size: number; path: string };

/** Millimetres. Large ones for laptops and furniture, small ones for chargers. */
export const stickers = { large: { w: 50, h: 25, across: 4, down: 10 }, small: { w: 20, h: 20, across: 10, down: 14 } } as const;
export type StickerSize = keyof typeof stickers;
