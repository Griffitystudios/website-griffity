/**
 * config/legalPages.ts
 *
 * Single source of truth for every legal page on the site
 * (Privacy Policy, Terms of Service, Cookie Policy, and any future
 * page like a Refund Policy or Accessibility Statement).
 *
 * To add a new legal page:
 *   1. Add a new key below (e.g. "refund-policy").
 *   2. Create app/refund-policy/page.tsx that renders
 *      <LegalPageLayout page={legalPages["refund-policy"]} />
 * That's it — sidebar, numbering, scroll-spy, and typography are
 * all handled by the shared layout.
 */

import type { LegalPagesConfig } from "./legalPages.types";

export const legalPages: LegalPagesConfig = {
  "privacy-policy": {
    slug: "privacy-policy",
    eyebrow: "Legal Governance",
    title: "Privacy Policy.",
    lastUpdated: "October 24, 2024",
    sections: [
      {
        id: "acceptance",
        navLabel: "Acceptance",
        heading: "Acceptance of Terms",
        content: [
          `By accessing or using the services provided by Griffity Studios Pvt. Ltd. ("Griffity Studios", "we", "us", or "our"), you agree to be bound by this Privacy Policy. If you do not agree with these terms, please do not use our services.`,
        ],
      },
      {
        id: "information-we-collect",
        navLabel: "Information We Collect",
        heading: "Information We Collect",
        content: [
          `We collect information you provide directly to us, such as your name, email address, phone number, and company details when you contact us, request a quote, or engage our services.`,
          `We also automatically collect certain technical information when you visit our website, including your IP address, browser type, device information, and browsing behavior through cookies and similar technologies.`,
        ],
      },
      {
        id: "how-we-use-information",
        navLabel: "How We Use Information",
        heading: "How We Use Your Information",
        content: [
          `We use the information we collect to deliver and improve our services, communicate with you about projects and proposals, process payments, and comply with legal obligations.`,
          `We may also use aggregated, non-identifying data to understand how visitors interact with our website and to inform our design and marketing decisions.`,
        ],
      },
      {
        id: "cookies-tracking",
        navLabel: "Cookies & Tracking",
        heading: "Cookies & Tracking Technologies",
        content: [
          `Our website uses cookies and similar tracking technologies to enhance your browsing experience. For full details on the types of cookies we use and how to manage them, please see our Cookie Policy.`,
        ],
      },
      {
        id: "data-sharing",
        navLabel: "Data Sharing",
        heading: "Data Sharing & Third-Party Disclosure",
        content: [
          `We do not sell your personal information. We may share your data with trusted third-party vendors who assist us in operating our website and delivering services, such as hosting providers and payment processors, all of whom are bound by confidentiality obligations.`,
          `We may also disclose information if required to do so by law or in response to valid requests by public authorities.`,
        ],
      },
      {
        id: "data-security",
        navLabel: "Data Security",
        heading: "Data Security",
        content: [
          `We implement reasonable administrative, technical, and physical safeguards designed to protect your information from unauthorized access, alteration, disclosure, or destruction. However, no method of transmission over the internet is completely secure.`,
        ],
      },
      {
        id: "data-retention",
        navLabel: "Data Retention",
        heading: "Data Retention",
        content: [
          `We retain personal information only for as long as necessary to fulfill the purposes outlined in this policy, or as required by applicable law, contractual obligations, or legitimate business needs.`,
        ],
      },
      {
        id: "your-rights",
        navLabel: "Your Rights",
        heading: "Your Rights & Choices",
        content: [
          `Depending on your location, you may have the right to access, correct, delete, or restrict the use of your personal information. To exercise any of these rights, please contact us using the details below.`,
        ],
      },
      {
        id: "childrens-privacy",
        navLabel: "Children's Privacy",
        heading: "Children's Privacy",
        content: [
          `Our services are not directed to individuals under the age of 16, and we do not knowingly collect personal information from children. If you believe a child has provided us with personal data, please contact us so we can remove it.`,
        ],
      },
      {
        id: "changes-to-policy",
        navLabel: "Changes to This Policy",
        heading: "Changes to This Policy",
        content: [
          `We may update this Privacy Policy from time to time. Any changes will be posted on this page with a revised "Last Updated" date. We encourage you to review this page periodically.`,
        ],
      },
      {
        id: "contact",
        navLabel: "Contact Us",
        heading: "Contact Us",
        content: [
          `If you have any questions about this Privacy Policy or how we handle your information, please reach out to us at hello@griffitystudios.com or through our contact page.`,
        ],
      },
    ],
  },

  "terms-of-service": {
    slug: "terms-of-service",
    eyebrow: "Legal Governance",
    title: "Terms of Service.",
    lastUpdated: "October 24, 2024",
    sections: [
      {
        id: "acceptance",
        navLabel: "Acceptance",
        heading: "Acceptance of Terms",
        content: [
          `By accessing or using the services provided by Griffity Studios Pvt. Ltd. ("Griffity Studios", "we", "us", or "our"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our services.`,
        ],
      },
      {
        id: "services",
        navLabel: "Services",
        heading: "Services",
        content: [
          `Griffity Studios provides web and app development, branding, design, content marketing, video production, 3D modeling, and related creative and digital services as outlined in individual project agreements or proposals.`,
        ],
      },
      {
        id: "ip-rights",
        navLabel: "IP Rights",
        heading: "Intellectual Property Rights",
        content: [
          `Unless otherwise agreed in writing, all intellectual property created during the course of a project remains the property of Griffity Studios until full payment has been received, at which point ownership transfers to the client as specified in the project agreement.`,
        ],
      },
      {
        id: "conduct",
        navLabel: "User Conduct",
        heading: "User Conduct",
        content: [
          `You agree not to misuse our services, attempt unauthorized access to our systems, or use our services for any unlawful purpose. We reserve the right to suspend access for any account found in violation of these terms.`,
        ],
      },
      {
        id: "payment",
        navLabel: "Payment",
        heading: "Payment Terms",
        content: [
          `Payment terms, including deposits, milestones, and final balances, are outlined in individual project quotations and invoices. Late payments may result in project delays or suspension of deliverables.`,
        ],
      },
      {
        id: "liability",
        navLabel: "Liability",
        heading: "Limitation of Liability",
        content: [
          `To the fullest extent permitted by law, Griffity Studios shall not be liable for any indirect, incidental, or consequential damages arising from the use of our services or deliverables.`,
        ],
      },
      {
        id: "privacy",
        navLabel: "Privacy",
        heading: "Privacy",
        content: [
          `Your use of our services is also governed by our Privacy Policy, which explains how we collect, use, and protect your personal information.`,
        ],
      },
      {
        id: "termination",
        navLabel: "Termination",
        heading: "Termination",
        content: [
          `Either party may terminate a project agreement in accordance with the terms specified in the applicable proposal or contract. Griffity Studios reserves the right to terminate access to our services for any breach of these terms.`,
        ],
      },
      {
        id: "governing-law",
        navLabel: "Governing Law",
        heading: "Governing Law",
        content: [
          `These Terms of Service shall be governed by and construed in accordance with the laws of Nepal, without regard to its conflict of law provisions.`,
        ],
      },
      {
        id: "contact",
        navLabel: "Contact Us",
        heading: "Contact Us",
        content: [
          `Questions about these Terms of Service can be directed to hello@griffitystudios.com or through our contact page.`,
        ],
      },
    ],
  },

  "cookie-policy": {
    slug: "cookie-policy",
    eyebrow: "Legal Governance",
    title: "Cookie Policy.",
    lastUpdated: "October 24, 2024",
    sections: [
      {
        id: "what-are-cookies",
        navLabel: "What Are Cookies",
        heading: "What Are Cookies",
        content: [
          `Cookies are small text files placed on your device when you visit a website. They help the site remember your preferences and understand how you interact with it.`,
        ],
      },
      {
        id: "how-we-use-cookies",
        navLabel: "How We Use Cookies",
        heading: "How We Use Cookies",
        content: [
          `We use cookies to keep our website functioning properly, remember your preferences, analyze site traffic, and understand which content resonates with our visitors.`,
        ],
      },
      {
        id: "types-of-cookies",
        navLabel: "Types of Cookies",
        heading: "Types of Cookies We Use",
        content: [
          `Essential cookies are required for core site functionality. Analytics cookies help us understand visitor behavior. Preference cookies remember choices you've made, such as language or region.`,
        ],
      },
      {
        id: "third-party-cookies",
        navLabel: "Third-Party Cookies",
        heading: "Third-Party Cookies",
        content: [
          `Some cookies on our site are placed by third-party services we use, such as analytics and advertising partners. These third parties may use cookies in accordance with their own privacy policies.`,
        ],
      },
      {
        id: "managing-cookies",
        navLabel: "Managing Preferences",
        heading: "Managing Your Cookie Preferences",
        content: [
          `Most browsers allow you to control cookies through their settings. You can choose to block or delete cookies, though doing so may affect the functionality of our website.`,
        ],
      },
      {
        id: "changes-to-policy",
        navLabel: "Changes to This Policy",
        heading: "Changes to This Policy",
        content: [
          `We may update this Cookie Policy periodically. Any changes will be reflected on this page with a revised "Last Updated" date.`,
        ],
      },
      {
        id: "contact",
        navLabel: "Contact Us",
        heading: "Contact Us",
        content: [
          `If you have questions about our use of cookies, please contact us at hello@griffitystudios.com.`,
        ],
      },
    ],
  },
};

export const legalPageSlugs = Object.keys(legalPages);