# Store reservations → Google Sheet

Sheet: [it club cest + id](https://docs.google.com/spreadsheets/d/1b1A9lm_N74x3fxBuRe6Ixi6tc2vnj75ghnCA7CJgy_w/edit)

The site never holds Google credentials. `POST /api/store/reserve` validates the reservation,
creates a code like `ITC-7K2QD`, and posts one row (including the payment screenshot) to an
Apps Script web app bound to the sheet. The screenshot is saved to a Drive folder and linked
in the sheet row.

## Setup (≈2 minutes) — MUST be done before reservations work

> **Important:** Nothing will appear on the sheet until this setup is complete.
> The site requires `STORE_SHEET_WEBHOOK_URL` and `STORE_SHEET_SECRET` to be set in the environment.

1. Open the sheet → **Extensions → Apps Script**.
2. Replace the editor content with the script below. Change `SECRET` to a long random string.
3. **Deploy → New deployment → Web app** — *Execute as:* **Me**, *Who has access:* **Anyone**. Authorise.
4. Copy the Web app URL (`https://script.google.com/macros/s/…/exec`).
5. Set the site environment variables:
   - `STORE_SHEET_WEBHOOK_URL` = the Web app URL
   - `STORE_SHEET_SECRET` = the same `SECRET`

The first reservation writes the header row automatically. The payment screenshot is saved to
a Drive folder named `IT Club Reservations` and its link is placed in the sheet's
"Payment screenshot" column.

```javascript
const SECRET = "change-me-long-random-string";
const SHEET_NAME = "Reservations";
const DRIVE_FOLDER_NAME = "IT Club Reservations";

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.secret !== SECRET) return json({ ok: false, error: "unauthorized" });
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(data.columns);
      sheet.getRange(1, 1, 1, data.columns.length).setFontWeight("bold");
      sheet.setFrozenRows(1);
    }

    // Save the payment screenshot (if any) to Drive and put its link in the row.
    let screenshotLink = "";
    if (data.screenshot) {
      const folder = getOrCreateFolder(DRIVE_FOLDER_NAME);
      const blob = Utilities.newBlob(Utilities.base64Decode(data.screenshot), "image/png", data.screenshotName || "payment.png");
      const file = folder.createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      screenshotLink = file.getUrl();
    }

    const row = data.row.map((cell, index) => String(cell).slice(0, 200));
    // Replace the screenshot column value with the Drive link.
    if (screenshotLink) row[10] = screenshotLink; // Column index 10 = "Payment screenshot"
    sheet.appendRow(row);
    return json({ ok: true });
  } catch (error) {
    return json({ ok: false, error: String(error) });
  } finally {
    lock.releaseLock();
  }
}

function getOrCreateFolder(name) {
  const iterator = DriveApp.getFoldersByName(name);
  return iterator.hasNext() ? iterator.next() : DriveApp.createFolder(name);
}

function json(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
```

Columns: Submitted at · Code · Kit · Eligibility · Price (EGP) · Name · Academic ID · Committee ·
Vest size · Phone · Payment screenshot · Status.

The payment number is `01221369648`. Members transfer EGP 250 to this number, then upload the
payment screenshot in the form. Everything is saved directly to the sheet — no WhatsApp step.
