import {
  emailAddress,
  errorResponse,
  FormError,
  limitRequests,
  line,
  readAttachment,
  readFormData,
  required,
  text,
  verifyRecaptcha,
} from "@/lib/form-security";
import { receive } from "@/lib/office/inbox";

export async function POST(req: Request) {
  try {
    limitRequests(req);
    const data = await readFormData(req);

    const name = required(line(data.get("name") || data.get("fullName"), "Name"), "Name");
    const email = emailAddress(data.get("email"));
    const position = required(line(data.get("position"), "Position"), "Position");
    const contact = line(data.get("contact"), "Contact");
    const message = text(data.get("message") || data.get("coverLetter"), "Message");
    const portfolio = line(data.get("portfolio"), "Portfolio link", 500);
    const cv = await readAttachment(data.get("attachment"));
    if (!cv) throw new FormError(400, "Attachment (CV) is required");

    // Last, because each token can only be used once.
    await verifyRecaptcha(data.get("recaptchaToken"));

    return await receive(
      req,
      { kind: "application", name, email, phone: contact, subject: position, body: message, link: portfolio, file: cv },
      {
      fromName: "HeyJob Form",
      replyTo: email,
      subject: `New Application Submission from ${name} for position ${position}`,
      text: `
Position: ${position}
Full Name: ${name}
Email: ${email}
Contact: ${contact}
Showreel or portfolio: ${portfolio || "Not given"}

Cover Letter / Message:
${message}
`,
      attachments: [cv],
      },
      process.env.SENDER_MAIL,
      process.env.CAREERS_RECEIVER || process.env.CONTACT_RECEIVER || process.env.SENDER_MAIL
    );
  } catch (err) {
    return errorResponse(err);
  }
}
