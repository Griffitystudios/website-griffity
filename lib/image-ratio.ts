import path from "path";
import sharp from "sharp";

/** Width divided by height of a picture in /public. Falls back to 16:9 when it cannot be read. */
export async function imageRatio(url: string): Promise<number> {
  try {
    const { width, height } = await sharp(path.join(process.cwd(), "public", decodeURIComponent(url))).metadata();
    return width && height ? width / height : 16 / 9;
  } catch {
    return 16 / 9;
  }
}
