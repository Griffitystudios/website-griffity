# griffitystudios.com

Next.js 15, React 19 and Tailwind CSS.

```bash
npm install
npm run dev      # http://localhost:3000
```

Copy `.env.example` to `.env` to use the forms. For local testing, also add `localhost` to the reCAPTCHA key's domains.

| To change | Open |
| --- | --- |
| Contact details, menu, numbers, services, clients, testimonials, FAQs | `content/site.ts` |
| Projects | `content/projects.ts` |
| Jobs | `app/data/jobs-data.ts` |
| Articles | `articles/` |
| Terms, privacy and cookies | `content/legal.ts` |
| Colours of dark and light mode | the top of `globals.css` |

Text in `[square brackets]` is a placeholder. It shows on your computer and the test site, and stays hidden on the live site.

Test site: see [deploy/TEST-SITE.md](deploy/TEST-SITE.md).
