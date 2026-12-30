/** Runs once when the server starts. */
export async function register() {
  // Keep this exact shape: Next.js then leaves these files out of the edge build
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { firstImport, updateOldDatabase } = await import("./lib/cms/first-import");
    const { startBackups } = await import("./lib/cms/backup");
    const { addNewWebsiteFiles } = await import("./lib/cms/media");
    await firstImport();
    updateOldDatabase();
    await addNewWebsiteFiles();
    startBackups();
    const { syncEveryone } = await import("./lib/office/google");
    setInterval(() => syncEveryone().catch((error) => console.error("Google Calendar:", error)), 60 * 60_000).unref();
  }
}
