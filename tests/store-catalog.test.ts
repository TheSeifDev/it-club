import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isIdOnlyUnlocked,
  normalizeDigits,
  RESERVATION_SHEET_COLUMNS,
  reservationCode,
  reservationSheetRow,
  STORE_BUNDLE_PRICE_EGP,
  STORE_ID_PRICE_EGP,
  STORE_INSTAPAY_NUMBER,
  STORE_WALLET_NUMBER,
  validateReservation,
} from "../lib/store/catalog.ts";

const full = {
  edition: "full",
  name: "  Seif   Ayman ",
  academicId: "٢٠٢٤ ١٢٣٤",
  committee: "IT",
  vestSize: "L",
  phone: "01221369648",
  paymentMethod: "INSTA",
};

describe("IT Club store reservation", () => {
  it("keeps the approved bundle price and payment numbers", () => {
    assert.equal(STORE_BUNDLE_PRICE_EGP, 250);
    assert.equal(STORE_INSTAPAY_NUMBER, "01113085079");
    assert.equal(STORE_WALLET_NUMBER, "01009622968");
  });

  it("accepts one complete reservation and normalises name and Arabic digits", () => {
    const result = validateReservation(full);
    assert.ok(result.ok);
    assert.equal(result.value.name, "Seif Ayman");
    assert.equal(result.value.academicId, "20241234");
    assert.equal(result.value.vestSize, "L");
    assert.equal(result.value.eligibility, null);
    assert.equal(result.value.phone, "01221369648");
  });

  it("requires every field the club asked for", () => {
    const result = validateReservation({});
    assert.equal(result.ok, false);
    if (!result.ok) {
      for (const field of ["name", "academicId", "committee", "phone"]) assert.ok(result.errors[field as keyof typeof result.errors], field);
    }
  });

  it("needs a vest size for the vest kit", () => {
    const noSize = validateReservation({ ...full, vestSize: undefined });
    assert.ok(!noSize.ok && noSize.errors.vestSize);
  });

  it("rejects invalid IDs, committees and phone numbers", () => {
    assert.equal(validateReservation({ ...full, academicId: "abc" }).ok, false);
    assert.equal(validateReservation({ ...full, committee: "RD" }).ok, false);
    assert.equal(validateReservation({ ...full, name: "12345" }).ok, false);
    assert.equal(validateReservation({ ...full, phone: "12345" }).ok, false);
    assert.equal(validateReservation({ ...full, phone: "+201012345678" }).ok, false);
  });

  it("builds readable unambiguous codes", () => {
    const code = reservationCode([0, 1, 31, 32, 200]);
    assert.match(code, /^ITC-[2-9A-HJ-NP-Z]{5}$/);
  });

  it("maps a reservation onto the sheet columns with the screenshot name", () => {
    assert.equal(normalizeDigits("۱۲۳"), "123");
    const result = validateReservation(full);
    assert.ok(result.ok);
    const row = reservationSheetRow("ITC-ABCDE", result.value, new Date("2026-11-28T00:00:00Z"), "payment.png");
    assert.equal(row.length, RESERVATION_SHEET_COLUMNS.length);
    assert.equal(row[1], "ITC-ABCDE");
    assert.equal(row[4], "250");
    assert.equal(row[6], "'20241234");
    assert.equal(row[7], "Information Technology");
    assert.equal(row[10], "payment.png");
    assert.equal(row[12], "INSTA");
  });

  it("supports the hidden 50 EGP ID + lanyard edition unlocked by query link", () => {
    assert.equal(STORE_ID_PRICE_EGP, 50);
    assert.equal(isIdOnlyUnlocked(undefined), false);
    assert.equal(isIdOnlyUnlocked("full"), false);
    assert.equal(isIdOnlyUnlocked("id-only"), true);

    const idOnly = validateReservation({
      edition: "id",
      name: "Seif Ayman",
      academicId: "20241234",
      committee: "IT",
      phone: "01221369648",
      paymentMethod: "محفظه",
    });
    assert.ok(idOnly.ok);
    assert.equal(idOnly.value.vestSize, null);

    const row = reservationSheetRow("ITC-ID123", idOnly.value, new Date("2026-11-28T00:00:00Z"), "payment.png");
    assert.equal(row.length, RESERVATION_SHEET_COLUMNS.length);
    assert.equal(row[2], "ID + lanyard");
    assert.equal(row[4], "50");
    assert.equal(row[8], "");
    assert.equal(row[12], "محفظه");
  });
});
