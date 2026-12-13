# Store Reservations — Google Sheet & Apps Script Setup

`POST /api/store/reserve` forwards confirmed reservations (12 columns defined in `RESERVATION_SHEET_COLUMNS` in `lib/store/catalog.ts`) plus the payment screenshot to a Google Apps Script Web App.

## 1. Environment Variables

Set both variables in Vercel (for **Production** and **Preview**, then redeploy) and in `.env.local` for local testing:

- `STORE_SHEET_WEBHOOK_URL` — Deployed Apps Script Web App URL matching:
  `https://script.google.com/macros/s/<deployment-id>/exec`
- `STORE_SHEET_SECRET` — Shared secret string matching `SECRET` in the Apps Script below.

## 2. Google Apps Script (`doPost`)

1. Open the target Google Sheet → **Extensions → Apps Script**.
2. Paste the script below, set `SECRET` (and optionally `DRIVE_FOLDER_ID` for payment screenshots).
3. **Deploy → New deployment → Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone` (required so server-to-server `POST` requests do not hit a Google login redirect)
4. Copy the `/exec` URL into `STORE_SHEET_WEBHOOK_URL`.

> **Privacy note:** The script below sets uploaded payment screenshots to `DriveApp.Access.PRIVATE` instead of `ANYONE_WITH_LINK` so transfer screenshots are only accessible to the sheet/Drive owner and explicitly authorized reviewers. If your team needs shared reviewer access, share the target Drive folder directly with your committee reviewers' Google accounts rather than enabling public link sharing.

```javascript
const SECRET = "REPLACE_WITH_STORE_SHEET_SECRET";
const SHEET_NAME = "Reservations";
const DRIVE_FOLDER_ID = ""; // Optional: folder ID for payment screenshots

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function allowedMimeType(rawMime) {
  if (rawMime === "image/jpeg" || rawMime === "image/webp" || rawMime === "image/png") {
    return rawMime;
  }
  return "image/png";
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (!data.secret || data.secret !== SECRET) {
      return jsonResponse({ ok: false, error: "unauthorized" });
    }

    const cache = CacheService.getScriptCache();
    const idempKey = typeof data.idempotencyKey === "string" ? data.idempotencyKey.trim() : "";
    if (idempKey && cache.get("store_idemp_" + idempKey)) {
      return jsonResponse({ ok: true, duplicate: true });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0 && Array.isArray(data.columns)) {
      sheet.appendRow(data.columns);
    }

    const row = Array.isArray(data.row) ? data.row.slice() : [];
    if (data.screenshot && data.screenshotName) {
      const mime = allowedMimeType(data.screenshotMime);
      const bytes = Utilities.base64Decode(data.screenshot);
      const blob = Utilities.newBlob(bytes, mime, data.screenshotName);
      const folder = DRIVE_FOLDER_ID
        ? DriveApp.getFolderById(DRIVE_FOLDER_ID)
        : DriveApp.getRootFolder();
      const file = folder.createFile(blob);
      file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
      if (typeof VIEWER_EMAILS !== "undefined" && VIEWER_EMAILS.length > 0) {
        file.addViewers(VIEWER_EMAILS);
      }
      if (row.length > 10) {
        row[10] = file.getUrl();
      }
    }

    sheet.appendRow(row);
    if (idempKey) {
      cache.put("store_idemp_" + idempKey, "1", 21600); // 6 hours
    }
    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}
```

## 3. Troubleshooting `HTTP 503` (`STORE_UNAVAILABLE`)

`POST /api/store/reserve` never returns `201` unless Google Apps Script confirms `{ "ok": true }`. When a `503` occurs, check Vercel Runtime Logs for `store.reserve.sheet_append_failed` (logged without PII, secrets, or webhook URLs) and inspect the `category` field:

- `missing_webhook_url` — `STORE_SHEET_WEBHOOK_URL` is unset in the active Vercel environment (Production vs Preview). Set it and redeploy.
- `invalid_webhook_url` — URL does not match `https://script.google.com/macros/s/<deployment-id>/exec` (for example, a `/dev` test URL was used).
- `missing_webhook_secret` — `STORE_SHEET_SECRET` is unset or empty.
- `invalid_upstream_json` — Apps Script returned HTML instead of JSON. Usually **Who has access** is not set to **Anyone**, or the deployment URL is outdated.
- `upstream_rejected` — Apps Script returned `{ ok: false }`. Most commonly `STORE_SHEET_SECRET` does not match `SECRET` in Apps Script, or the script threw an error (check **Apps Script → Executions**).
- `upstream_http_error` — Google returned a non-2xx HTTP status (`upstreamStatus` is logged).
- `timeout` / `network_error` — Apps Script did not finish within 15 seconds or failed at the network layer. Client retries reuse the same `idempotencyKey` so `CacheService` prevents duplicate rows if the first write actually succeeded.
