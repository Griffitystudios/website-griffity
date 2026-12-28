/** Runs once when the server starts. */
export async function register() {
  // Keep this exact shape: Next.js then leaves these files out of the edge build
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { firstImport, updateOldDatabase } = await import("./lib/cms/first-import");
    const { startBackups } = await import("./lib/cms/backup");
    await firstImport();
    updateOldDatabase();
    startBackups();
  }
}
