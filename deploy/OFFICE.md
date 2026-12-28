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

## Good to know

- `content/start/` and `articles/` only fill an empty database on the first start. After that, change content in the panel, not in the code.
- The panel needs a server that keeps files, like this one. It does not work on Vercel, so the live website has to run from this server when the redesign goes live.
- What can be edited, and every permission, is listed in `lib/cms/schema.ts`. Add a field there and it appears in the form.
- Messages from the forms still go to the addresses in `.env`.

## Letters and contracts

- Four kinds: offer letter, experience letter, employment contract, and a general letter. The wording is in `lib/office/letter-templates.ts`. It is plain text: have an HR person or lawyer check the contract before it is used for real staff.
- Each letter takes its number from the reference register (types OFF, EXP, CON, LET), so it appears under Reference numbers too.
- Letters are not edited after they are made. A letter can be cancelled with a reason; the number stays in the register.
- Permission: Roles → Letters and contracts. Level 1 makes letters for their own department, level 2 sees every department, level 3 can cancel any letter.
- Salaries are not written into letters.

## Clients and projects

- Clients have a contact, email, phone, address, PAN and notes. A project belongs to one client and takes that client's department.
- Statuses: Not started, Running, Waiting for client, On hold, Done. The due date cannot be before the start date.
- A client with projects cannot be removed; remove the projects first.
- Permission: Roles → Clients and projects. Level 1 sees and changes their own department, level 2 every department, level 3 can also remove.
- Project lead is written as free text for now. It is not linked to staff accounts yet.

## Invoices, bills and vendors

- Invoices are numbered in the reference register (type INV). Each invoice belongs to one client, and only people in that client's department can make it.
- VAT is 13%, added only when VAT is on in Settings and the invoice date is on or after the VAT start date. Old invoices keep their VAT.
- Payments: an invoice cannot be paid more than its balance. A payment cannot be removed yet; ask for it to be added if you need to undo one.
- An invoice can be cancelled only before any payment, with a reason. Its number stays in the register.
- Bills: the amount is the total on the vendor's bill, VAT included. Bills can be paid in part.
- Permission: Roles → Invoices, bills and vendors. Level 1 makes and sees their own department, level 2 sees every department and records payments, level 3 cancels and removes.


## Parts 7, 8 and 9: reports, records, client portal

- **Reports** (`/office/reports`): money by month, what clients still owe, projects by status, letters by kind, and payroll for paid months. Each block shows only what the person's level allows. Amounts are paisa in the database and shown in rupees.
- **Assets, announcements, meetings and procedures** (`/office/assets`, `/office/announcements`, `/office/meetings`, `/office/sops`): one table (`records`) with a fixed set of fields per kind. Each item belongs to a department, or to everyone (announcements only, and only for people who see every department). Pinned announcements show on the start page. Removing needs level 3 in `records`.
- **Client portal** (`/portal`): each client can have one sign-in, made from the client's page in `/office` (level 2 in Clients and projects). The office types the password itself, since email is not sent yet. The client sees their own projects (not the internal notes) and their own invoices that are not cancelled, and can print them. Turning the login off signs the client out and blocks sign-in. A client with a portal login cannot be removed; turn it off first.
- The portal uses its own cookie (`griffity_portal`, 14 days), so it never opens `/office`. `/portal` is kept out of search engines in `robots.ts` and the page metadata.
- New tables (`records`, `portal_accounts`, `portal_sessions`) are created on start. No manual step is needed, but back up `data` first as usual.
- Reports and the client portal show the same figures as the invoice and payroll records. The accountant should still check those records before real use.
