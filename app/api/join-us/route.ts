import {
  emailAddress,
  errorResponse,
  FormError,
  limitRequests,
  line,
  readAttachment,
  readFormData,
  required,
  sendFormMail,
  text,
  verifyRecaptcha,
} from "@/lib/form-security";

export async function POST(req: Request) {
  try {
    limitRequests(req);
    const data = await readFormData(req);

    const name = required(line(data.get("name") || data.get("fullName"), "Name"), "Name");
    const email = emailAddress(data.get("email"));
    const position = required(line(data.get("position"), "Position"), "Position");
    const contact = line(data.get("contact"), "Contact");
    const message = text(data.get("message") || data.get("coverLetter"), "Message");
    const cv = await readAttachment(data.get("attachment"));
    if (!cv) throw new FormError(400, "Attachment (CV) is required");

    // Last, because each token can only be used once.
    await verifyRecaptcha(data.get("recaptchaToken"));

    await sendFormMail({
      fromName: "HeyJob Form",
      replyTo: email,
      subject: `New Application Submission from ${name} for position ${position}`,
      text: `
Full Name: ${name}
Email: ${email}
Contact: ${contact}

Cover Letter / Message:
${message}
`,
      attachments: [cv],
    });

    return Response.json({ success: true });
  } catch (err) {
    return errorResponse(err);
  }
}
