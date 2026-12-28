// The policy text, word for word from the design. Ask a lawyer to check it before launch.
// To review: neither policy mentions reCAPTCHA or résumés, and "Data Protection Officer" is still named.

export type Block = { text?: string; heading?: string; list?: string[] };
export type Section = { title: string; blocks: Block[] };

/** Show the date of the last change here, for example "December 28, 2026". */
export const updated = "[date]";

export const terms: Section[] = [
  {
    "title": "Acceptance of Terms",
    "blocks": [
      {
        "text": "By accessing or using the services provided by Griffity Studios Pvt. Ltd. (\"Griffity Studios\", \"we\", \"us\", or \"our\"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our services."
      }
    ]
  },
  {
    "title": "Services Description",
    "blocks": [
      {
        "text": "Griffity Studios provides creative agency services including but not limited to Branding, Web & App Development, Marketing, Video Production, and 3D Modeling. The specific scope of work for each project will be defined in a separate Service Agreement or Statement of Work (SOW)."
      }
    ]
  },
  {
    "title": "Intellectual Property",
    "blocks": [
      {
        "text": "Unless otherwise agreed upon in writing, Griffity Studios retains all rights, title, and interest in and to any creative assets, code, or methodologies developed prior to or independently of a specific project. Upon full payment of all fees, the Client is granted specific ownership or usage rights as defined in the project SOW."
      }
    ]
  },
  {
    "title": "User Obligations and Conduct",
    "blocks": [
      {
        "text": "Clients are expected to provide timely feedback, necessary assets, and accurate information to ensure project success. You agree not to use our services for any unlawful purpose or in any way that could damage, disable, or impair our operations."
      }
    ]
  },
  {
    "title": "Payment and Refunds",
    "blocks": [
      {
        "text": "Project milestones and payment schedules are strictly enforced. Standard terms require a commencement deposit. All payments are non-refundable once creative or development work has initiated, unless otherwise specified in your individual contract."
      }
    ]
  },
  {
    "title": "Limitation of Liability",
    "blocks": [
      {
        "text": "To the maximum extent permitted by law, Griffity Studios shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of our services or any deliverables provided."
      }
    ]
  },
  {
    "title": "Privacy and Data",
    "blocks": [
      {
        "text": "We value your privacy. Any personal information or project data shared with us is handled in accordance with our Privacy Policy. We implement industry-standard security measures to protect your information."
      }
    ]
  },
  {
    "title": "Termination",
    "blocks": [
      {
        "text": "Either party may terminate a project engagement with written notice if the other party breaches these terms. Upon termination, the Client is responsible for payment for all work completed up to the date of termination."
      }
    ]
  },
  {
    "title": "Governing Law",
    "blocks": [
      {
        "text": "These Terms of Service shall be governed by and construed in accordance with the laws of Nepal. Any disputes arising from these terms shall be subject to the exclusive jurisdiction of the courts in Kathmandu, Nepal."
      }
    ]
  },
  {
    "title": "Contact Information",
    "blocks": [
      {
        "text": "For questions regarding these Terms, please contact us at:"
      },
      {
        "list": [
          "Email: info@griffitystudios.com",
          "Address: Mahalaxmisthan, Lalitpur, Nepal",
          "Phone: +977 9861292675"
        ]
      }
    ]
  }
];

export const privacy: Section[] = [
  {
    "title": "Introduction and Scope",
    "blocks": [
      {
        "text": "At Griffity Studios, your privacy is a cornerstone of our digital ethics. This policy outlines how we handle personal information when you interact with our brand, use our websites, or engage our creative services. We are committed to transparency in our data practices."
      }
    ]
  },
  {
    "title": "Information We Collect",
    "blocks": [
      {
        "text": "We gather information to provide high-quality services and improve your experience. This includes:"
      },
      {
        "list": [
          "Personal identification (Name, email, phone number)",
          "Project-related data and creative briefs",
          "Usage data (IP addresses, browser types, session duration)",
          "Billing and transaction history"
        ]
      }
    ]
  },
  {
    "title": "How We Use Your Information",
    "blocks": [
      {
        "text": "Data isn't just numbers to us; it’s a tool for better storytelling and service delivery. We use your information to:"
      },
      {
        "list": [
          "Execute contract obligations and project deliverables",
          "Communicate updates regarding your creative projects",
          "Analyze site traffic to refine our digital presence",
          "Comply with legal and regulatory requirements"
        ]
      }
    ]
  },
  {
    "title": "Data Sharing and Third Parties",
    "blocks": [
      {
        "text": "We do not sell your personal information. We may share data with vetted third-party partners who assist in our operations, such as cloud hosting providers, payment processors, and analytics tools, strictly under confidentiality agreements."
      }
    ]
  },
  {
    "title": "Data Security and Retention",
    "blocks": [
      {
        "text": "We implement industry-standard encryption and security protocols to protect your data. Your information is retained only as long as necessary to fulfill the purposes for which it was collected or to comply with legal obligations."
      }
    ]
  },
  {
    "title": "Your Rights and Choices",
    "blocks": [
      {
        "text": "You maintain control over your data. Depending on your location, you have the right to access, rectify, or erase your personal information. You may also object to processing or request data portability at any time."
      }
    ]
  },
  {
    "title": "Cookies and Tracking",
    "blocks": [
      {
        "text": "Griffity Studios uses cookies to understand how visitors interact with our portfolio. These small files help us remember your preferences and provide a seamless navigation experience across our site."
      }
    ]
  },
  {
    "title": "International Data Transfers",
    "blocks": [
      {
        "text": "As a global agency based in Kathmandu, your data may be processed on servers located outside your home country. We ensure all transfers comply with international data protection standards."
      }
    ]
  },
  {
    "title": "Changes to This Policy",
    "blocks": [
      {
        "text": "We may update this policy periodically to reflect changes in our practices or for legal reasons. We encourage you to review this page regularly to stay informed about how we are protecting your information."
      }
    ]
  },
  {
    "title": "Contact Us",
    "blocks": [
      {
        "text": "If you have questions about this Privacy Policy or our data practices, please contact our Data Protection Officer:"
      },
      {
        "list": [
          "Griffity Studios Pvt. Ltd.",
          "Mahalaxmisthan, Lalitpur, Nepal",
          "Email: info@griffitystudios.com"
        ]
      }
    ]
  }
];

export const cookies: Section[] = [
  {
    "title": "What Are Cookies?",
    "blocks": [
      {
        "text": "Cookies are small text files that are stored on your computer or mobile device when you visit a website. They are widely used to make websites work more efficiently, as well as to provide information to the owners of the site."
      },
      {
        "text": "At Griffity Studios, we use cookies to enhance your browsing experience, remember your preferences, and understand how you interact with our digital portfolio."
      }
    ]
  },
  {
    "title": "How We Use Cookies",
    "blocks": [
      {
        "text": "We use cookies for several reasons, including:"
      },
      {
        "list": [
          "To provide essential functionality such as secure logins.",
          "To analyze our traffic and improve our website's performance.",
          "To remember your preferences and settings for future visits.",
          "To assist in our marketing efforts and track the effectiveness of our campaigns."
        ]
      }
    ]
  },
  {
    "title": "Types of Cookies We Use",
    "blocks": [
      {
        "heading": "Essential Cookies"
      },
      {
        "text": "These are necessary for the website to function and cannot be switched off. They are usually set in response to actions made by you, such as setting your privacy preferences or filling in forms."
      },
      {
        "heading": "Analytics Cookies"
      },
      {
        "text": "These cookies allow us to count visits and traffic sources so we can measure and improve the performance of our site. They help us know which pages are the most and least popular."
      },
      {
        "heading": "Functionality Cookies"
      },
      {
        "text": "These enable the website to provide enhanced functionality and personalization. They may be set by us or by third-party providers whose services we have added to our pages."
      },
      {
        "heading": "Targeting/Advertising Cookies"
      },
      {
        "text": "These cookies may be set through our site by our advertising partners. They may be used by those companies to build a profile of your interests and show you relevant adverts on other sites."
      }
    ]
  },
  {
    "title": "Third-Party Cookies",
    "blocks": [
      {
        "text": "In some special cases, we also use cookies provided by trusted third parties. The following section details which third-party cookies you might encounter through this site:"
      },
      {
        "list": [
          "Google Analytics: To help us understand how you use the site and ways that we can improve your experience.",
          "Vimeo/YouTube: For embedded video content showcasing our production work.",
          "Meta/LinkedIn: For social media tracking and integration."
        ]
      }
    ]
  },
  {
    "title": "Managing Your Preferences",
    "blocks": [
      {
        "text": "You can prevent the setting of cookies by adjusting the settings on your browser. Be aware that disabling cookies will affect the functionality of this and many other websites that you visit."
      },
      {
        "text": "To opt-out of being tracked by Google Analytics across all websites, visit: tools.google.com/dlpage/gaoptout"
      }
    ]
  },
  {
    "title": "Data Collected",
    "blocks": [
      {
        "text": "The information we collect via cookies includes your IP address, browser type, operating system, referring URLs, and information on actions taken on our website. This data is primarily used in an aggregated, anonymous form."
      }
    ]
  },
  {
    "title": "Retention Period",
    "blocks": [
      {
        "text": "The length of time a cookie will stay on your device depends on whether it is a \"persistent\" or \"session\" cookie. Session cookies stay until you stop browsing. Persistent cookies stay until they expire or are deleted."
      }
    ]
  },
  {
    "title": "Changes to This Policy",
    "blocks": [
      {
        "text": "We may update this Cookie Policy from time to time in order to reflect, for example, changes to the cookies we use or for other operational, legal, or regulatory reasons."
      }
    ]
  },
  {
    "title": "Contact Us",
    "blocks": [
      {
        "text": "If you have any questions about our use of cookies or other technologies, please email us at info@griffitystudios.com."
      }
    ]
  }
];
