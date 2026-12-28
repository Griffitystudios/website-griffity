/** Shown only to people who pressed Preview in the admin panel. */
export default function PreviewBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-[70] flex items-center justify-center gap-5 bg-gold px-5 py-2.5 text-[14px] font-medium text-navy">
      Preview: this page includes drafts that visitors cannot see.
      <a href="/office/preview?stop=1" className="font-semibold underline underline-offset-4">Stop preview</a>
    </div>
  );
}
