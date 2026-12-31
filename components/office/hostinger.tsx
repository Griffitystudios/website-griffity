/** The office only sends. Answers, and emails that came back, are in the company's inbox at Hostinger. */
const INBOX = "https://mail.hostinger.com/auth/login?redirect=/mailboxes/INBOX";
export const inlineLink = "text-label underline underline-offset-4";

export const HostingerInbox = ({ text }: { text: string }) => <a href={INBOX} target="_blank" rel="noopener noreferrer" className={inlineLink}>{text}</a>;

/** One line under the emails of an invoice, and under its receipts */
export const NotArrived = () => <p className="-mt-3 mb-6 px-1 text-[13px] text-soft">Not arrived? Check the address first. An email that came back is usually in the <HostingerInbox text="Hostinger inbox" />.</p>;
