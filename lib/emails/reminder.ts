/**
 * Legacy reminder and happy-birthday email bodies.
 *
 * These are the pre-modernisation HTML templates, restored deliberately:
 * no hidden preheader, no emoji in the body, plain black text on white, and
 * the original automated-email footer. Subject lines are the original fixed
 * subjects too. Keep this template free of hidden content and remote assets
 * when updating copy or layout later.
 */

import { sanitizeHeaderValue } from "../reminders";

const FONT = "Helvetica, Arial, sans-serif";
const LINK_BLUE = "#2a88f3";

/* -------------------------------------------------------------------------- */
/* Public types                                                               */
/* -------------------------------------------------------------------------- */

export interface ReminderEmailData {
  /** Recipient address. Only the local part is used, as a greeting. */
  user: string;
  /** Birthday names falling today (raw stored names, no punctuation). */
  today: string[];
  /** Birthdays in the next three days. */
  upcoming: { name: string; daysUntil: number; dateLabel: string }[];
  /** Recipient timezone, e.g. `Asia/Kolkata`. */
  timezone: string;
  /** Public site origin, e.g. `https://slax.vercel.app`. */
  siteUrl: string;
}

export interface BirthdayEmailData {
  /** Recipient address. */
  user: string;
  /** Birthday person / account owner's name. */
  name: string;
  /** Recipient timezone, e.g. `Asia/Kolkata`. */
  timezone: string;
  /** Public site origin, e.g. `https://slax.vercel.app`. */
  siteUrl: string;
}

interface NormalisedReminder {
  today: string[];
  upcoming: { name: string; dateLabel: string }[];
}

/* -------------------------------------------------------------------------- */
/* Small helpers                                                              */
/* -------------------------------------------------------------------------- */

function copyrightYear(): number {
  return new Date().getFullYear();
}

/**
 * Escape user-provided text before interpolating it into the HTML bodies.
 * Names come from the database, so a stored `<script>` (or an `&`, quote or
 * apostrophe) must render as text rather than become markup.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Collapse control characters and runs of whitespace for text/subjects. */
function cleanText(value: string): string {
  return value
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Remove complete tag-like sequences from a stored name before it is shown.
 * The result is still untrusted text and must be escaped for its context.
 */
function plainName(value: string): string {
  return cleanText(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** A stored name, cleaned for display and escaped for HTML output. */
function displayName(value: string): string {
  return escapeHtml(
    cleanText(value).replace(/<[^>]*>/g, " ").replace(/[<>]/g, "")
  );
}

/** A stored name, made safe for a mail header. */
function headerName(name: string): string {
  return sanitizeHeaderValue(
    cleanText(name)
      .replace(/<[^>]*>/g, " ")
      .replace(/[<>]/g, ""),
    60
  );
}

/**
 * Normalise the caller-supplied origin. We only accept absolute http(s) URLs
 * (query strings are not expected) and fall back to the production origin so a
 * broken config can never turn into a `javascript:` link in an email.
 */
function normalizeSiteUrl(value: string): string {
  const trimmed = typeof value === "string" ? value.trim() : "";
  const withoutSlash = trimmed.replace(/\/+$/, "");
  if (/^https?:\/\/[^\s"'<>]+$/i.test(withoutSlash)) {
    return withoutSlash;
  }
  return "https://slax.vercel.app";
}

/** Greeting handle derived from the recipient address. */
function greetingFromEmail(user: string): string {
  const at = user.indexOf("@");
  const localPart = (at > 0 ? user.slice(0, at) : user).trim();
  return localPart.length > 0 ? localPart : "there";
}

function normaliseReminder(data: ReminderEmailData): NormalisedReminder {
  const today = (Array.isArray(data.today) ? data.today : [])
    .filter((name): name is string => typeof name === "string")
    .map(plainName)
    .filter((name) => name.length > 0);

  const upcoming = (Array.isArray(data.upcoming) ? data.upcoming : [])
    .filter(
      (item): item is ReminderEmailData["upcoming"][number] =>
        item !== null && typeof item === "object"
    )
    .map((item) => ({
      name: typeof item.name === "string" ? plainName(item.name) : "",
      dateLabel:
        typeof item.dateLabel === "string" ? cleanText(item.dateLabel) : "",
    }))
    .filter((item) => item.name.length > 0);

  return { today, upcoming };
}

/* -------------------------------------------------------------------------- */
/* Legacy HTML shell                                                          */
/* -------------------------------------------------------------------------- */

function legacyColumn(innerRows: string): string {
  return `<!--[if mso | IE]><table align="center" border="0" cellpadding="0" cellspacing="0" class="" style="width:600px;" width="600" ><tr><td style="line-height:0px;font-size:0px;mso-line-height-rule:exactly;"><![endif]-->
  <div style="margin:0px auto;max-width:600px;">
    <table align="center" border="0" cellpadding="0" cellspacing="0" role="presentation" style="width:100%;">
      <tbody>
        <tr>
          <td style="direction:ltr;font-size:0px;padding:20px 0;text-align:center;">
            <!--[if mso | IE]><table role="presentation" border="0" cellpadding="0" cellspacing="0"><tr><td class="" style="vertical-align:top;width:600px;" ><![endif]-->
            <div class="mj-column-per-100 mj-outlook-group-fix" style="font-size:0px;text-align:left;direction:ltr;display:inline-block;vertical-align:top;width:100%;">
              <table border="0" cellpadding="0" cellspacing="0" role="presentation" style="vertical-align:top;" width="100%">
                <tbody>
                  ${innerRows}
                </tbody>
              </table>
            </div>
            <!--[if mso | IE]></td></tr></table><![endif]-->
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <!--[if mso | IE]></td></tr></table><![endif]-->`;
}

function legacyDocument(columns: string): string {
  return `<!doctype html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <title></title>
  <!--[if !mso]><!-->
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <!--<![endif]-->
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style type="text/css">
    #outlook a { padding: 0; }
    body { margin: 0; padding: 0; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic; }
    p { display: block; margin: 13px 0; }
  </style>
  <!--[if mso]>
    <noscript>
    <xml>
    <o:OfficeDocumentSettings>
      <o:AllowPNG/>
      <o:PixelsPerInch>96</o:PixelsPerInch>
    </o:OfficeDocumentSettings>
    </xml>
    </noscript>
  <![endif]-->
  <!--[if lte mso 11]>
    <style type="text/css">
      .mj-outlook-group-fix { width:100% !important; }
    </style>
  <![endif]-->
  <style type="text/css">
    @media only screen and (min-width:480px) {
      .mj-column-per-100 { width: 100% !important; max-width: 100%; }
    }
  </style>
  <style media="screen and (min-width:480px)">
    .moz-text-html .mj-column-per-100 { width: 100% !important; max-width: 100%; }
  </style>
  <style type="text/css">
    @media only screen and (max-width:480px) {
      table.mj-full-width-mobile { width: 100% !important; }
      td.mj-full-width-mobile { width: auto !important; }
    }
  </style>
</head>
<body style="word-spacing:normal;">
  <div style="">
    ${columns}
  </div>
</body>
</html>`;
}

function logoRow(logoUrl: string, width: number): string {
  return `<tr>
    <td align="center" style="font-size:0px;padding:10px 25px;word-break:break-word;">
      <table border="0" cellpadding="0" cellspacing="0" role="presentation" style="border-collapse:collapse;border-spacing:0px;">
        <tbody>
          <tr>
            <td style="width:${width}px;">
              <img height="auto" src="${escapeHtml(
                logoUrl
              )}" alt="Slax" style="border:0;display:block;outline:none;text-decoration:none;height:auto;width:100%;font-size:13px;" width="${width}" />
            </td>
          </tr>
        </tbody>
      </table>
    </td>
  </tr>`;
}

function footerColumn(
  siteUrl: string,
  linkLabel: string,
  variant: "reminder" | "birthday"
): string {
  const font = variant === "birthday" ? "helvetica" : "Helvetica, sans-serif";
  const firstPadding =
    variant === "birthday"
      ? "padding:10px 25px;padding-top:30px;"
      : "padding:10px 25px;padding-bottom:14px;";
  const secondPadding =
    variant === "birthday"
      ? "padding:10px 25px;padding-top:10px;"
      : "padding:10px 25px;padding-bottom:10px;";

  return legacyColumn(`<tr>
    <td align="center" style="font-size:0px;${firstPadding}word-break:break-word;">
      <div style="font-family:${font};font-size:15px;line-height:1;text-align:center;color:#000000;">This is an automated email, if you don't want to hear from us you may login to <a style="text-decoration:none;color:${LINK_BLUE}" href="${escapeHtml(
        siteUrl
      )}">${escapeHtml(
        linkLabel
      )}</a> and delete your account. Thank You</div>
    </td>
  </tr>
  <tr>
    <td align="center" style="font-size:0px;${secondPadding}word-break:break-word;">
      <div style="font-family:${font};font-size:15px;line-height:1;text-align:center;color:#000000;">&#169; ${copyrightYear()} Slax. All rights reserved</div>
    </td>
  </tr>`);
}

/* -------------------------------------------------------------------------- */
/* Reminder email                                                             */
/* -------------------------------------------------------------------------- */

export function buildReminderEmail(data: ReminderEmailData): {
  subject: string;
  html: string;
  text: string;
} {
  const siteUrl = normalizeSiteUrl(data.siteUrl);
  const logoUrl = `${siteUrl}/logo.png`;
  const greeting = escapeHtml(cleanText(greetingFromEmail(data.user)));
  const content = normaliseReminder(data);

  const header = legacyColumn(`${logoRow(logoUrl, 160)}
    <tr>
      <td align="center" style="font-size:0px;padding:10px 25px;word-break:break-word;">
        <div style="font-family:${FONT};font-size:24px;font-weight:bold;line-height:1;text-align:center;color:#000000;">Hey ${greeting},</div>
      </td>
    </tr>`);

  let columns = header;

  if (content.today.length > 0) {
    const names = content.today
      .map(
        (name) =>
          `<div style="font-family:Helvetica, sans-serif;font-size:15px;line-height:1;text-align:center;color:#000000;">${displayName(
            name
          )}.</div>`
      )
      .join("");
    columns += legacyColumn(`<tr>
      <td align="center" style="font-size:0px;padding:10px 25px;padding-bottom:15px;word-break:break-word;">
        <div style="font-family:${FONT};font-size:20px;font-weight:bold;line-height:1;text-align:center;color:#000000;">Make sure you wish them today</div>
      </td>
    </tr>
    <tr>
      <td align="center" style="font-size:0px;padding:10px 25px;padding-bottom:15px;word-break:break-word;">
        ${names}
      </td>
    </tr>`);
  }

  if (content.upcoming.length > 0) {
    const entries = content.upcoming
      .map(
        (item) =>
          `<div style="font-family:Helvetica, sans-serif;font-size:15px;line-height:1;text-align:center;color:#000000;">${displayName(
            item.name
          )}'s birthday on ${escapeHtml(item.dateLabel)}.</div>`
      )
      .join("");
    columns += legacyColumn(`<tr>
      <td align="center" style="font-size:0px;padding:10px 25px;padding-bottom:15px;word-break:break-word;">
        <div style="font-family:${FONT};font-size:20px;font-weight:bold;line-height:1;text-align:center;color:#000000;">Upcoming Birthdays</div>
      </td>
    </tr>
    <tr>
      <td align="center" style="font-size:0px;padding:10px 25px;padding-bottom:15px;word-break:break-word;">
        ${entries}
      </td>
    </tr>`);
  }

  columns += footerColumn(siteUrl, "slax", "reminder");

  const html = legacyDocument(columns);

  const textLines: string[] = [
    `Hey ${cleanText(greetingFromEmail(data.user))},`,
    "",
  ];
  if (content.today.length > 0) {
    textLines.push("Make sure you wish them today");
    for (const name of content.today) {
      textLines.push(`${name}.`);
    }
    textLines.push("");
  }
  if (content.upcoming.length > 0) {
    textLines.push("Upcoming Birthdays");
    for (const item of content.upcoming) {
      textLines.push(`${item.name}'s birthday on ${item.dateLabel}.`);
    }
    textLines.push("");
  }
  textLines.push(
    `This is an automated email, if you don't want to hear from us you may login to slax at ${siteUrl} and delete your account. Thank You`,
    "",
    `© ${copyrightYear()} Slax. All rights reserved`
  );

  return {
    subject: "Birthday Reminder from Slax",
    html,
    text: `${textLines.join("\n").replace(/\n{3,}/g, "\n\n").trim()}\n`,
  };
}

/* -------------------------------------------------------------------------- */
/* Happy birthday email                                                       */
/* -------------------------------------------------------------------------- */

export function buildBirthdayEmail(data: BirthdayEmailData): {
  subject: string;
  html: string;
  text: string;
} {
  const siteUrl = normalizeSiteUrl(data.siteUrl);
  const logoUrl = `${siteUrl}/logo.png`;
  const name = plainName(data.name) || "friend";
  const safeName = displayName(name);
  const subject = sanitizeHeaderValue(
    `Happy Birthday ${headerName(name)}`,
    90
  );

  const columns =
    legacyColumn(`${logoRow(logoUrl, 100)}
    <tr>
      <td align="center" style="font-size:0px;padding:10px 25px;padding-top:80px;word-break:break-word;">
        <div style="font-family:helvetica;font-size:35px;line-height:1;text-align:center;color:#000000;">Happy Birthday ${safeName}</div>
      </td>
    </tr>
    <tr>
      <td align="center" style="font-size:0px;padding:10px 25px;padding-top:40px;word-break:break-word;">
        <div style="font-family:sans-serif,Arial,Georgia,Helvetica;font-size:15px;line-height:20px;text-align:center;color:#000000;">Hold Tight!!! Your life is about to blast into the stratosphere. 10, 9, 8, 7, 6, 5, 4, 3. 2 1 HAPPY BIRTHDAY!! P.S. don't forget your seatbelt.</div>
      </td>
    </tr>`) + footerColumn(siteUrl, "Slax", "birthday");

  const html = legacyDocument(columns);

  const text = `Happy Birthday ${name}

Hold Tight!!! Your life is about to blast into the stratosphere. 10, 9, 8, 7, 6, 5, 4, 3. 2 1 HAPPY BIRTHDAY!! P.S. don't forget your seatbelt.

This is an automated email, if you don't want to hear from us you may login to Slax at ${siteUrl} and delete your account. Thank You

© ${copyrightYear()} Slax. All rights reserved
`;

  return { subject, html, text };
}
