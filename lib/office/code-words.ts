// The choices for a QR code of one's own. For the form and for the server.

export const places = { "bottom-right": "Bottom right", "bottom-center": "Bottom middle", "bottom-left": "Bottom left", "top-right": "Top right", "top-left": "Top left" } as const;
export type Place = keyof typeof places;
export type CodeLook = {
  place: Place; /** Side of the code, in mm. A picture counts as an A4 page. */ size: number; /** From the edge, in mm */ edge: number;
  pages: "last" | "first" | "all"; words: boolean; /** White behind it */ back: boolean; /** For dark designs */ light: boolean;
};
export const firstLook: CodeLook = { place: "bottom-right", size: 20, edge: 12, pages: "last", words: true, back: false, light: false };
