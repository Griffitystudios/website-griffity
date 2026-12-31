import {
  emailAddress,
  errorResponse,
  escapeHtml,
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
    const contact = line(data.get("contact"), "Contact");
    const message = required(
      text(data.get("message") || data.get("coverLetter"), "Message"),
      "Message"
    );
    const attachment = await readAttachment(data.get("attachment"));

    // Last, because each token can only be used once.
    await verifyRecaptcha(data.get("recaptchaToken"));

    return await receive(req, { kind: "message", name, email, phone: contact, subject: "", body: message, file: attachment }, {
      fromName: "Griffity Web Contact",
      replyTo: email,
      subject: contact ? `New Contact Message from ${name}` : `New Message from ${name}`,
      text: `
Full Name: ${name}
Email: ${email}
${contact ? `Contact: ${contact}` : ""}
Message:
${message}
    `,
      html: `
      <p><strong>Full Name:</strong> ${escapeHtml(name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(email)}</p>
      ${contact ? `<p><strong>Contact:</strong> ${escapeHtml(contact)}</p>` : ""}
      <p><strong>Message:</strong></p>
      <p style="white-space: pre-wrap">${escapeHtml(message)}</p>
    `,
      attachments: attachment ? [attachment] : [],
    });
  } catch (err) {
    return errorResponse(err);
  }
}
