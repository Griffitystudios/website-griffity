# The office

Open `/office` on the website, for example https://test.griffitystudios.com/office.

## First admin, or an admin who is locked out

Run this in the website's folder on the server. It prints a link to choose a password, and turns off that person's phone code in case the phone is lost.

```bash
docker compose exec web node scripts/admin-link.mjs you@example.com "Your Name"
```

Invite everyone else from **People** in the panel.

## Where things are kept

Everything made in the panel is in one Docker volume, `site-data`: `griffity.db` (website and people), `office.db` (company records), uploads, company files in `private`, and one backup of both databases a day for 14 days.
Updating the website does not touch it. **Never run `docker compose down -v`**, because `-v` deletes it.

Copy it to a file you can download and keep somewhere else:

```bash
docker compose exec -T web tar czf - -C /app data > ~/griffity-backup-$(date +%F).tar.gz
```

Put a backup back (this replaces what is there now):

```bash
docker compose stop web
docker compose run --rm -T --entrypoint sh web -c "rm -rf data/* && tar xzf - -C /app" < ~/griffity-backup-2026-12-28.tar.gz
docker compose start web
```

## Bigger uploads

Downloads accepts files up to 50 MB. nginx has to allow that too, in this website's own file in `/etc/nginx/sites-available`:

```nginx
client_max_body_size 55m;
```

Then `sudo nginx -t && sudo systemctl reload nginx`.

## Attendance and leave

- Every time is Nepal time. Office hours, kinds of leave and holidays are under **Work rules**.
- Leave is approved by an admin, a role with full access to "Attendance and leave" (HR), or the head of the department (chosen under Settings).
- People with attendance, leave or reference numbers cannot be removed, only turned off.

## Payroll

- Only admins, and roles with "Payroll" access, see salaries. They also need their phone code turned on.
- A month goes from draft to approved (numbers are locked) to paid (payslips become visible to staff).
- The income tax table, SSF percent and pay day are under **Payroll rules**. The table is for 2083/84 and must be changed when the government changes it.

## Letters, minutes and board meetings

- **Letters and contracts**: a blank letter, or one of the ready papers. **Minutes**: open a meeting in the calendar and press "Write minutes", or start with an empty one. **Board meetings**: only for people with that permission (owners have it). They never show in a client portal.
- A draft saves by itself. **Finish** gives it a reference number and a QR code and locks it. **Correct it** makes a new version with the same number and a new code; the old code then says that there is a newer version.
- Two people cannot write over each other: the second one is told to reload.
- The editor: titles, sizes, colours, highlight, lists, checklists, tables, pictures (10 MB each), links, new page. Everything is also in the PDF. Text from Word, websites or WhatsApp loses its fonts and colours, but keeps bold and lists.
- **Nepali**: Unicode works everywhere. The button with the two letters changes text from the old Preeti font to Unicode.
- **Dates**: pick the day in the English or the Nepali calendar. On the paper it can be English, Nepali or both, with the day of the week or not. The Nepali calendar in `lib/nepali.ts` goes from 2070 to 2089. Years that are not printed in the official patro yet are a forecast, so compare each new year once.
- To-dos in minutes become real tasks when "Make a task" is ticked.
- Sharing: "Send by email" opens the Email section with the PDF attached. WhatsApp gets a private link for 90 days. "Share with client" shows letters and minutes in the portal, where the client can press "Looks right".
- Signing: everyone can only sign where their own name stands. Without the tick "Line to sign" only the name is written, and nobody is asked to sign.
- The letterhead: Settings → Company details (address, phones, email, website) and Settings → Letterhead (the big g, the awards).

## Reference numbers

- A number is company, department, kind, date and count: `GS-BS-LET-2026-12-30-07`. The count goes on through the whole year. Numbers made before this have only the year and stay as they are.

## Signatures and the code on papers

- Every QR code on a paper has the words "Scan to Verify Authenticity" beside it. Invoices, receipts and quotations carry one. It opens `/check/…` on the website: is the paper real, its number, date and amount, and the last four digits of the bank account.
- Everyone adds their own signature under **My account** and can only sign with that one. A changed signature stays on the papers that were signed with it.
- The code has the address of the website it was made on (`SITE_URL`), so papers from the test website open the test website.

## Good to know

- `content/start/` and `articles/` only fill an empty database on the first start. After that, change content in the panel, not in the code.
- The panel needs a server that keeps files, like this one. It does not work on Vercel, so the live website has to run from this server when the redesign goes live.
- What can be edited, and every permission, is listed in `lib/cms/schema.ts`. Add a field there and it appears in the form.
- Messages from the forms still go to the addresses in `.env` by email, and are also saved in the office (next part).

## Messages, applications and visitors

- **Website messages** (the consultation form and the online shop questionnaire) and **Job applications**: saved first, then emailed from and to the Gmail in `.env`, with the old names and subjects. When Gmail fails, the page says so and the visitor still sees "Thank you".
- Who sees them: super admins, Owner; also roles with "sales" or "business" in the name (messages) and HR (applications). Change it under **Roles**: "Website messages", "Job applications", "Website visitors".
- The CV is deleted 12 months after the application, by itself. The rest stays until someone deletes it.
- **Visitors** (`data/visits.db`): counted by the website itself, without cookies and without internet addresses. The same person on two days counts twice. Kept for 25 months. Office people who are signed in are not counted, so test it in a private window.
- Google Analytics runs only on public pages, and only after "Accept". So Google shows fewer visitors than the office; that is right. Ahrefs has no cookies and runs on public pages. The test site sends nothing to either, but shows the question.
- Links for ads and posts: add `?utm_source=facebook&utm_campaign=dashain` to the address, then the page shows them under Campaigns.
- In Google Analytics, mark these as key events (Admin → Events): `generate_lead`, `job_application`, `call_click`, `email_click`, `whatsapp_click`.
- Google Search Console: open https://search.google.com/search-console → Add property → Domain → `griffitystudios.com`, put the TXT record it shows into the domain's DNS at Hostinger, press Verify. Then Sitemaps → `https://www.griffitystudios.com/sitemap.xml` → Submit.

## Prompts and links

- Everyone who can sign in sees everything there and can add prompts and links. People change and delete their own; a super admin can do it for all.

## Results in numbers on a project page

- Portfolio → a project → "Results in numbers". Each number gets its own drawing, chosen from what is typed: `75%` fills a circle, `+40%` shows before and after, `360°` goes round, `3x` gets bigger, `24` or `4 weeks` becomes dots, `10k+` becomes many dots, `0` stays empty, and words like `Top 10` get a ring.
- The colours are Griffity's own: gold on dark, navy on light.

## Amber on the website

- After a form is sent, a popup with Amber says thank you. The cookie question has Amber too. The pictures are in `public/images/amber`, made by `node design/square-pages/amber-popups.js`.
- The page behind the QR code on papers has her too: what she does shows the answer. Made by `node design/square-pages/amber-check.js`.
- To see the cookie question again: Cookie policy page → "Change my cookie choice", or a private window.

## Google, AI answers and speed

- Name, address, phone, hours and social media in "Company details", the services, the FAQs and the open jobs are also written in the form that Google and AI read (`lib/json-ld.ts`). Keep them right in `/office` and this follows by itself. Write the hours like "Mon–Fri, 10 am – 5 pm".
- The picture for shared links is `public/logos/og-cover.jpg`.
- `/contact-us` is the homepage, opened at the contact part. The address stays `/contact-us`.
- HTTP/2 makes the pages load faster. It is one word in the nginx file: `listen 443 ssl http2;`

## Bring website content from the test site to the live site

`bash deploy/copy-website.sh`, run in `/home/deploy/griffity-new` after both sites are on the same version. It copies projects, articles, pages and pictures. People, clients, invoices and messages of the live site stay. It makes a backup in `/root` first and prints a list. What was changed later on the live site stays too. From now on it is easier to write on the live site itself: a draft is not shown to visitors.

## Products

- Website → **Products**. Two kinds of page: "System or app" (screens, what it does, what is inside) and "Printed or made to hold" (picture, details, how many, order).
- After the update there are three drafts: Griffity Office, Griffity Magazine, Griffity Calendar. **Nothing is public until one is published.** Then "Products" comes into the menu by itself, the part on the homepage shows (the first three with "Show on the homepage"), and `/products` works. Take the last one off, and all of it goes away again.
- Texts in [brackets] never show on the real website, only on the test site.
- No price: the button asks instead of ordering. The button opens WhatsApp (the link in Company details) with a written message, or fills in the form on the page. No payment is taken on the website.
- The names and numbers in the pictures of Griffity Office are invented.
- Permission: Roles → Products. After the update every role has the same as for the portfolio.

## QR codes for other files

- **QR codes** in the menu, only for super admins. For certificates and other files that were made in another program.
- Write what it is, for whom and the date. Then download the code as PNG or SVG, or add the file (PDF, PNG, JPG, WebP, 40 MB) and the code is put on it: place, size, distance from the edge, which page, dark or white code, with or without a box.
- Each code gets a new reference number (department and kind of paper), uses one from the register, or has none. The number can stand beside the code. Cancelling the code also cancels a number that was made with it, and a code stops counting when its number is cancelled in the register.
- A scan opens `/check/…` and shows the number, what, who, date and note. The file itself is only shown when "Everyone who scans can open the file" is ticked.
- A cancelled code stays in the list, and a scan says that it was cancelled. The reason is only shown in the office.
- The code opens the website it was made on. Codes for real papers are made on the live site, never on the test site.
- The added files are in the private folder. They belong in the backup like the other private files.

## Letters and contracts

- "New paper" starts with a blank letter or one of eleven ready papers: offer letter, employment contract, experience letter, salary certificate, promotion and new pay, warning letter, relieving letter, internship certificate, confidentiality agreement, client agreement, project handover. They are drawn after "Company documents" in Figma.
- What stays empty in the form stays in [brackets] in the paper. "Finish" lists what is still in brackets.
- Everything can be changed: the big title, the lines under it, the text, the signatures and the look (letter, big title, or certificate in landscape).
- The first wording is in `lib/office/letter-templates.ts`. **Have a lawyer check the contract, the warning, the confidentiality agreement and the client agreement, and the accountant the salary certificate, before the first real one.**
- **Who sees what**: offers, contracts, salary certificates, promotions and warnings need the permission "Contracts, pay and warnings" (owners and HR have it; change it under Roles). The person who has to sign sees the paper once it is finished. The register shows only the kind and the number, not the name. Emails with these papers are hidden from people who may see everyone's shared emails.
- The other papers follow "Letters and contracts": level 1 for their own department, level 2 every department.
- A name that is the same as someone who works here can sign in the office. Everyone else signs on paper.
- Kinds in the numbers: OFF, CON, EXP, SAL, PRO, WAR, REL, INT, NDA, AGR, HAN, LET.

## Sending invoices and receipts

Set up once, under **Settings** (admins only):

1. **Bank accounts**: add each one. Someone chooses one every time an invoice is sent.
2. **Email addresses**: type the password of the real mailbox, info@griffitystudios.com. The other addresses are aliases of it, so this one password is enough. It is checked with Hostinger before it is stored. Choose the owner of every personal address. An address with a mailbox of its own can have its own password.
3. "Invoices and receipts go out from" is sales@griffitystudios.com. This address is also printed on invoices, receipts, quotations and statements, and shown on the page behind the QR code. noreply@ is only for codes.
4. "A copy of everything goes to" is griffitystudios@gmail.com.

- **Currency**: every invoice and quotation has its own, rupees first. It is on the PDF, in the email and on the receipt. The next invoice for the same client starts with the last currency.
- For other currencies the rate of Nepal Rastra Bank for that day is filled in (buying rate) and can be changed. It is only for reports, which are always in rupees. When money arrives, the rupees the bank really gave can be typed in. Statements keep every currency apart.
- **Discount**: an amount or a percent. A percent is also printed on the paper.
- **Past due**: when a client still owes something, the older invoices show under the lines of a new invoice and in the Send window. Tick the ones to ask for again. They stand under the total on the PDF and in the message, never as a line, so nothing is counted twice. One that is paid or cancelled drops off by itself. Only the same client and the same currency.
- Money for such an invoice pays the oldest invoice first. The client gets one receipt with every invoice on it. Removing that payment removes it from all of them.
- **Send by email**: the subject, message and PDF are ready. Choose the bank account, check, send. The bank account is also printed on the PDF and stays with that invoice.
- **WhatsApp** opens the chat with the message and a private link to the PDF. The link works for 90 days and stops when the invoice is cancelled. The office cannot see if the message was really sent there.
- **Mark as received**: the full amount is filled in. Confirm saves the payment, makes the receipt and emails it from sales@. Type a smaller amount for a part payment.
- **TDS** is a percent or rupees. A percent is counted on the amount before VAT and is remembered for the client. Bank fee and "Something else" are optional. What arrived, TDS and fees together can never be more than the balance. In reports, "Received" is only what arrived.
- If the receipt email fails, the payment is still saved. Press "Send again" on the invoice.
- "Not sure if it reached…" means the connection broke while sending. Look for the copy before sending again.
- Invoices and receipts always go out from sales@. Other addresses are for the Email section. Personal ones can only be used by their owner, also not by admins.
- Who: level 1 in "Invoices, bills and vendors" sends invoices of their own department, level 2 sends all and records payments.
- Passwords are locked with the key in `data/mail.key`. Without that file they have to be typed again. Never share the data folder.
- Another mail company: set `MAIL_HOST` and `MAIL_PORT` (465 or 587) in `.env`.

## Email

- **Who**: Roles → Email. Level 1 sends and sees their own. Level 2 also sees what others sent from shared addresses. Emails from a personal address are only shown to their owner. The Owner role has it from the start; an admin turns it on for other roles.
- **The first time** everyone reads "Work emails sent from here are saved by Griffity Studios." and confirms their own email address with a code. A copy of everything they send goes there. Company addresses are not accepted, because they all arrive in info@.
- The company's copy goes to the address under Settings → Email addresses. Only admins see that address.
- **Files**: 15 MB together. They are deleted here 90 days after sending, together with the pictures in the text. The text and the names of the files stay. Look for the files in the copy.
- **Signatures** are in `lib/office/signature.ts`, the pictures in `public/images/signature`. Name and phone are changed under Settings → Email addresses. Each one starts with "Best regards," unless the email already ends with it. Invoices and receipts have them too, without Amber, because she is at the top there. "Copy it for Hostinger" (under the text) needs the new website to be live, because the pictures come from there.
- Answers arrive in info@ at Hostinger. The office has no inbox; the Email page, sent emails and invoices link to it, also for emails that came back.
- Not for newsletters: 60 emails an hour for each person, 10 people in "To".

## Amber in the office

She shows on empty lists, on the sign-in page, when an invoice is paid in full, when all your tasks are done, and with a cake on a birthday. Birthdays (day and month, no year) are under Staff → the person. The invoice and receipt emails have her at the top, and your own words stay as you wrote them.

## Festivals

Office → Festivals. For everyone who may publish the homepage (Roles → "Homepage, festivals, Portfolio and Insights pages").

- **Automatic** turns a festival on and off by itself, in Nepal time. **On** shows it now, until the day you choose or until you turn it off. **Off** never shows it.
- It shows on every page of the website. The homepage has the most; articles, policies and the job form are calmer, so they stay easy to read. The office and the client portal stay as they are.
- Only one shows at a time. One turned on by hand wins. After that a festival on its own day wins from one that is still coming, and Nepal's festivals win from the others.
- Festivals that follow the moon or the Nepali calendar are filled in until the end of 2031. From 30 days before, the start page asks someone to compare the date with the patro. Correct it under "Dates".
- **Years on the new year drawings** (2027, 2084) count on by themselves every 1 July. You can write another year on this page. It stays until the next 1 July, so an old year is never shown by mistake.
- Amber wears the clothes of the day everywhere she sits, and stands beside the drawing at the end of every page and over the check-in box. Not on Eid. Her drawings are in `lib/amber/draw.ts`, and `/amber/sits.svg?wear=holi` shows one.
- The wish on the homepage ("Happy Dashain") takes the place of "Scroll to explore" while a festival is on. The wishes are in `lib/festivals/dates.ts`.
- The Griffity anniversary is on 20 June. The number on the cake is counted from the year under its "Dates".
- The next years go in `lib/festivals/dates.ts`, in `moving`.
- The drawings are in `lib/festivals/drawings.json`, exported from the Figma section "Festival effects". Visitors only download the one that is on.
- People who turned off animations on their phone or computer see a still picture.

## Pictures that draw themselves (articles and projects)

Website → Articles, or Website → Portfolio. "Automatic" draws the picture, "My own picture" uses a file. The preview in the form is the same drawing as on the website.

- **Articles**: made from the title and the topic. Each of the nine topics has its own colours and drawing. The colour follows the topic and can be changed under "Colour". The small card uses the words before ":" or "?", or your own words. A photo can take the place of the drawing. All older articles use this; their old picture is still stored under "My own picture".
- **Projects**: ten looks, in the client's colour. The colour comes from the logo and can be changed. When something is missing, the logo or the name shows until it is there. Projects from before keep their own picture.
- A 3D render needs a see-through background (PNG) to stand on the round base. Otherwise it gets a frame.
- **What we made** gives each part (website, app, print and so on) its own place on the project page. "Full project" arranges the same pictures on the cover.
- A project can be under more than one filter. Filters and topics without anything in them stay hidden.
- The drawings are in `lib/covers/`. After changing one, raise `EDITION` in `lib/covers/spec.ts`. Finished pictures are kept in `data/covers`; that folder can always be deleted.

## Roles

- **Super admin** can do everything. The first super admin is protected: nobody else can change, turn off or remove that account, and only that account can make another super admin.
- **Owner** is for the partners: sees everything, makes invoices for any client, but cannot change people, roles or settings. Salaries show only as monthly totals.
- Every other role is a set of levels, changed under **Roles**.

## Projects and tasks

- Everyone sees the projects and tasks they are in, whatever their role. Other projects depend on the level in "Clients and projects": 1 own department, 2 every department, 3 can also remove.
- Anyone in a project can give a task, or the whole project, to anyone in the office. The person gets a notification, and an email when email is set up.
- The lead (and people with level 2) look after the plan, the people and what the client sees.
- The client follows a project in `/portal`: progress, milestones, and only the tasks, files and messages marked "client can see". Notes are never shown. The client can approve a milestone or ask for changes.

## Calendar and Google Calendar

The office calendar works by itself. To let people connect their own Google Calendar, make keys once:

1. Open https://console.cloud.google.com with the company's Google account and make a project called "Griffity Office".
2. **APIs and services → Library**: find "Google Calendar API" and press Enable.
3. **Google Auth Platform**: fill in the app name, support email and contact email. Audience: External.
4. **Data access → Add scopes**: `.../auth/calendar.app.created` and `.../auth/calendar.events.owned.readonly`.
5. **Clients → Create client → Web application**. Under "Authorised redirect URIs" add
   `https://test.griffitystudios.com/office/google/callback` and `https://www.griffitystudios.com/office/google/callback`.
6. Put the two keys in `.env` on the server, then `docker compose up -d`:

```
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
```

While the app is in "Testing", add each person's Gmail under **Audience → Test users**; Google then asks them to connect again every 7 days. Press **Publish app** and send it for verification to end that. Google decides how long that takes.
If the secret is changed later, everyone has to connect again, because the stored keys are locked with it.

## Attendance with the door code

Under **Work rules**, in this order:

1. Make a link and open it on the tablet at the door. The link works once.
2. Everyone opens **My phone** on their own phone and registers it. HR approves it under **Staff** by typing the four numbers the phone shows.
3. Turn it on. The plain buttons then stop working.
4. On the office Wi-Fi, add the internet you use and turn on "Phones must be on the office Wi-Fi". Without it, someone could send a photo of the code within 20 seconds. If the office internet gets a new address, add it again.

From home it needs an approved "Work from home" day, the person's own phone, and a note at check-out. If a phone is lost or broken, HR corrects the day and removes the phone.
The phone has to use the same browser it registered with. The address must be https.

## Fingerprint or face machine

Works with machines that have "ADMS" or "Cloud Server" (ZKTeco and similar). In the machine's menu type the website's name and port 443 with HTTPS on, or port 80 when the machine has no HTTPS. It then appears under Work rules, where HR approves it and fills in each person's number.
This was tested with a pretend machine only, so check it with the real one before relying on it.

nginx has to let the machine in without the test site's password, and on port 80 without sending it to https:

```nginx
# in both server blocks of this website
location /iclock/ {
    auth_basic off;
    proxy_pass http://127.0.0.1:3101;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

The door screen and phones also meet the test site's password, once each.

## Papers (PDF)

Invoice, tax invoice, quotation, receipt and payslip are drawn after the frames in Figma, with the same measurements (`lib/office/pdf.ts`). Reports, letters, statements and lists use the same header, title and footer. The screen and the print are the PDF itself, so they never differ.

- The bank details and PAN come from **Settings**, the name at the signature from **Payroll rules**. Without that name, the person who made the paper is printed.
- The awards in the footer come from the website's Awards.
- A PDF holds only what the person can already see on the screen.

## Quotations and receipts

- **Quotations** take their number from the register (type QUO). "Make invoice from it" fills in the invoice form.
- Every recorded payment gets a receipt number (type REC). For older payments, press "Make receipt". Removing a payment cancels its receipt number.
- The discount is taken off before VAT.

## Invoices, bills and vendors

- Invoices are numbered in the reference register (type INV). Each invoice belongs to one client, and people with level 1 make them for their own department, level 2 for any client.
- VAT is 13%, added only when VAT is on in Settings and the invoice date is on or after the VAT start date. Old invoices keep their VAT.
- Payments: an invoice cannot be paid more than its balance. Level 3 can remove a payment that was a mistake, with a reason.
- An invoice can be cancelled only before any payment, with a reason. Its number stays in the register.
- Bills: the amount is the total on the vendor's bill, VAT included. Bills can be paid in part.
- Permission: Roles → Invoices, bills and vendors. Level 1 makes and sees their own department, level 2 sees every department and records payments, level 3 cancels and removes.


## Parts 7, 8 and 9: reports, records, client portal

- **Reports** (`/office/reports`): money by month, what clients still owe, projects by status, letters by kind, and payroll for paid months. Each block shows only what the person's level allows. Amounts are paisa in the database and shown in rupees.
- **Assets, announcements and procedures** (`/office/assets`, `/office/announcements`, `/office/sops`; meetings are in the calendar): one table (`records`) with a fixed set of fields per kind. Each item belongs to a department, or to everyone (announcements only, and only for people who see every department). Pinned announcements show on the start page. Removing needs level 3 in `records`.
- **Client portal** (`/portal`): each client can have one sign-in, made from the client's page in `/office` (level 2 in Clients and projects). The office types the password itself, since email is not sent yet. The client sees their own projects (not the internal notes) and their own invoices that are not cancelled, and can print them. Turning the login off signs the client out and blocks sign-in. A client with a portal login cannot be removed; turn it off first.
- The portal uses its own cookie (`griffity_portal`, 14 days), so it never opens `/office`. `/portal` is kept out of search engines in `robots.ts` and the page metadata.
- New tables (`records`, `portal_accounts`, `portal_sessions`) are created on start. No manual step is needed, but back up `data` first as usual.
- Reports and the client portal show the same figures as the invoice and payroll records. The accountant should still check those records before real use.

## The video at the top of the homepage
- The busy Durbar Square: `public/video/durbar-*`, day for light mode and night for dark mode, each for computers and phones. Another one is chosen under Website → Homepage. The first videos (`hero-*`) are still in the library.
- The drawing is code, in `design/durbar-video`. After a change: `python3 render.py day night day-phone night-phone` (needs Chrome, ffmpeg and Playwright), then raise `VIDEOS` in `lib/content.ts`, because browsers keep a video for a day.

## Maintenance, and the page that is not found
- **Maintenance** (Team, super admins only) closes the website for visitors. They see "New roof, same Griffity." with the time it opens again, if you filled one in. It can open by itself at that time.
- The office, the client portal, QR codes on papers and links in emails stay open. Super admins who are signed in still see the website, with a gold line at the bottom.
- Visitors get code 503, so Google knows it is short and keeps your places. `middleware.ts` does this; when it cannot read the switch, the website stays open.
- The pictures of both pages are in `public/images/square` and move by themselves. They are code: `node design/square-pages/make.js`, then `node design/square-pages/closed.js`, then raise `EDITION` in `components/site/square.tsx`.

The switch needs a running website. For the moments when it is not running, such as the few seconds of an update, nginx can show the same page from one file:

```bash
sudo mkdir -p /var/www/griffity && sudo cp deploy/closed/griffity-closed.html /var/www/griffity/
```

Then in this website's own file in `/etc/nginx/sites-available`, inside `server { … }`:

```nginx
error_page 502 504 =503 /griffity-closed.html;
location = /griffity-closed.html { root /var/www/griffity; internal; }
```

Then `sudo nginx -t && sudo systemctl reload nginx`.

## The first day: 1 January 2027

- There is no countdown and no welcome screen. Both were removed on 31 December 2026.
- The old website runs on the same server and shows its normal homepage until the switch.
- The switch to the new website is done by `deploy/launch.sh` (its first lines say how). The new website runs in `/home/deploy/griffity-new` on port 3102, the old one in `/home/deploy/griffity` on 3100. `bash deploy/launch.sh back` shows the old one again.
