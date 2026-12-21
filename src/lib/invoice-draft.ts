import { fields } from "./records";
import { minorUnits, type Currency, type InvoiceLine } from "./batch3/invoice-calculation";

export const invoiceStore = "invoiceDraft";
export const logoLimit = 5 * 1024 * 1024;
type Contact = { name: string; company: string; email: string; phone: string; address: string };
export type SavedInvoice = {
  fields: { issuer: string; client: string; invoiceNumber: string; issueDate: string; dueDate: string; payment: string; note: string; accent: string };
  issuer: Contact; client: Contact; paper: "A4" | "Letter"; currency: Currency;
  items: InvoiceLine[]; discount: { kind: "fixed" | "percent"; value: string }; tax: string;
  logo?: { blob: Blob; name: string };
};
type Entry = { token: string; value: SavedInvoice | null };
const contactKeys = ["name", "company", "email", "phone", "address"];
const bounded = (v: unknown, max: number): v is string => typeof v === "string" && v.length <= max;
function contact(v: unknown) {
  return fields(v, contactKeys) && contactKeys.every(k => bounded(v[k], k === "address" ? 600 : k === "email" ? 200 : 120));
}
export function validInvoice(v: unknown): v is SavedInvoice {
  if (!fields(v, ["fields", "issuer", "client", "paper", "currency", "items", "discount", "tax"]) &&
      !fields(v, ["fields", "issuer", "client", "paper", "currency", "items", "discount", "tax", "logo"])) return false;
  const f = v.fields;
  return fields(f, ["issuer", "client", "invoiceNumber", "issueDate", "dueDate", "payment", "note", "accent"]) &&
    bounded(f.issuer, 2000) && bounded(f.client, 2000) && bounded(f.invoiceNumber, 45) &&
    bounded(f.issueDate, 10) && bounded(f.dueDate, 10) && bounded(f.payment, 500) && bounded(f.note, 500) &&
    typeof f.accent === "string" && /^#[0-9a-f]{6}$/i.test(f.accent) && contact(v.issuer) && contact(v.client) &&
    (v.paper === "A4" || v.paper === "Letter") && typeof v.currency === "string" && Object.hasOwn(minorUnits, v.currency) &&
    Array.isArray(v.items) && v.items.length >= 1 && v.items.length <= 100 &&
    v.items.every(i => fields(i, ["description", "quantity", "unitPrice"]) && bounded(i.description, 2000) &&
      bounded(i.quantity, 11) && bounded(i.unitPrice, 14)) &&
    fields(v.discount, ["kind", "value"]) && (v.discount.kind === "fixed" || v.discount.kind === "percent") &&
    bounded(v.discount.value, 20) && bounded(v.tax, 20) &&
    (v.logo === undefined || (fields(v.logo, ["blob", "name"]) && v.logo.blob instanceof Blob &&
      v.logo.blob.size <= logoLimit && ["image/png", "image/jpeg", "image/webp"].includes(v.logo.blob.type) && bounded(v.logo.name, 255)));
}
function entry(v: unknown): Entry {
  if (v === undefined) return { token: "", value: null };
  if (!fields(v, ["token", "value"]) || typeof v.token !== "string" || !v.token ||
      (v.value !== null && !validInvoice(v.value))) throw Error("The saved invoice draft is invalid. It was preserved.");
  return v as Entry;
}
export function readInvoice(db: IDBDatabase): Promise<Entry> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(invoiceStore), request = tx.objectStore(invoiceStore).get("current");
    let value: Entry;
    request.onsuccess = () => { try { value = entry(request.result); } catch (e) { reject(e); } };
    tx.oncomplete = () => resolve(value);
    tx.onabort = () => reject(tx.error);
  });
}
export function writeInvoice(db: IDBDatabase, token: string, value: SavedInvoice): Promise<string> {
  if (!validInvoice(value)) return Promise.reject(Error("Draft exceeds the allowed field or logo limits."));
  return new Promise((resolve, reject) => {
    const tx = db.transaction(invoiceStore, "readwrite"), store = tx.objectStore(invoiceStore);
    const request = store.get("current"), next = crypto.randomUUID();
    let failure: unknown;
    request.onsuccess = () => {
      try {
        if (entry(request.result).token !== token) throw Error("The invoice changed in another tab. Reload before saving.");
        store.put({ token: next, value }, "current");
      } catch (error) { failure = error; tx.abort(); }
    };
    tx.oncomplete = () => resolve(next);
    tx.onabort = () => reject(failure ?? tx.error);
  });
}
// A tombstone invalidates writes queued in other tabs, including tabs that loaded an empty draft.
export function clearInvoice(tx: IDBTransaction) {
  tx.objectStore(invoiceStore).put({ token: crypto.randomUUID(), value: null }, "current");
}
