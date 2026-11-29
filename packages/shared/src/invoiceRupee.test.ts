import { describe, expect, it } from 'vitest';
import {
  amountInWords,
  emptyInvoiceDoc,
  emptyProfile,
  invoiceAsText,
  invoiceLineCents,
  invoiceRoundFor,
  invoiceTotals,
  invoiceUnitCents,
  packageInvoiceLine,
  parseInvoiceDoc,
  roundedInvoice,
  roundRupee,
  type InvoiceDoc,
  type InvoiceItem,
} from './index';

// Whole rupees on a rupee invoice (2026-11-29, the founder: "always round off to nearest rupee not paise", and for the words "fix by
// applying changes in 11"). The rule rides on the invoice itself (`round: 'rupee'`), so an invoice made before it reads exactly as it did.

const plain: InvoiceDoc = emptyInvoiceDoc();
const rupee: InvoiceDoc = { ...plain, round: 'rupee' };
const line = (unitCents: number, quantity = 1): InvoiceItem => ({ description: 'x', quantity, unitCents });
const whole = (n: number) => n % 100 === 0;

describe('rounding to the rupee', () => {
  it('half a rupee goes up', () => {
    expect(roundRupee(333350)).toBe(333400);
    expect(roundRupee(333349)).toBe(333300);
    expect(roundRupee(50)).toBe(100);
    expect(roundRupee(49)).toBe(0);
    expect(roundRupee(0)).toBe(0);
    expect(roundRupee(-150)).toBe(-200);
  });
  it('only a new or draft rupee invoice takes the rule; one already sent, paid or void keeps what it had', () => {
    expect(invoiceRoundFor('INR', 'new')).toBe('rupee');
    expect(invoiceRoundFor('INR', 'draft')).toBe('rupee');
    expect(invoiceRoundFor('USD', 'new')).toBeUndefined();
    expect(invoiceRoundFor('INR', 'sent')).toBeUndefined();
    expect(invoiceRoundFor('INR', 'sent', 'rupee')).toBe('rupee');
    expect(invoiceRoundFor('INR', 'paid')).toBeUndefined();
    expect(invoiceRoundFor('INR', 'void', 'rupee')).toBe('rupee');
  });
  it('a package of 3 for ₹10,000 is 3 at ₹3,333, the line ₹9,999', () => {
    const profile = { ...emptyProfile(), formatName: '', formatNameInline: '' };
    const row = { name: 'Starter', units: 3, feeCents: 10_000_00 };
    const item = packageInvoiceLine(row, profile, 'rupee');
    expect(item.quantity).toBe(3);
    expect(item.unitCents).toBe(3333_00);
    expect(invoiceLineCents(item, rupee)).toBe(9999_00);
    expect(invoiceTotals([item], rupee).total).toBe(9999_00);
    // Without the rule a package keeps its paise, as before.
    expect(packageInvoiceLine(row, profile).unitCents).toBe(333333);
    // Half a rupee goes up: 2 for ₹1,001 is ₹500.50 each, so ₹501.
    expect(packageInvoiceLine({ name: '', units: 2, feeCents: 1001_00 }, profile, 'rupee').unitCents).toBe(501_00);
  });
  it('a typed unit cost and every line are whole rupees', () => {
    expect(invoiceUnitCents(line(333350), rupee)).toBe(333400);
    expect(invoiceUnitCents(line(333350), plain)).toBe(333350);
    expect(invoiceLineCents(line(333350, 3), rupee)).toBe(3 * 333400);
    expect(invoiceTotals([line(333350, 3), line(99_99)], rupee).subtotal).toBe(3 * 333400 + 100_00);
  });
  it('the discount, flat or a percent, is whole rupees', () => {
    expect(invoiceTotals([line(10_000_00)], { ...rupee, discountMode: 'flat', discountValue: 100_50 }).discount).toBe(101_00);
    // 3.33% of ₹9,999 is ₹332.97, so ₹333.
    expect(invoiceTotals([line(9999_00)], { ...rupee, discountMode: 'percent', discountValue: 333 }).discount).toBe(333_00);
  });
  it('GST: IGST once, CGST and SGST each on half the rate', () => {
    const t = invoiceTotals([line(1005_00)], { ...rupee, gstBps: 1800 });
    expect([t.gst, t.cgst, t.sgst]).toEqual([181_00, 0, 0]);
    const s = invoiceTotals([line(1005_00)], { ...rupee, gstBps: 1800, gstSplit: true });
    expect([s.cgst, s.sgst, s.gst]).toEqual([90_00, 90_00, 180_00]);
    expect(s.total).toBe(1185_00);
  });
  it('TDS to deduct is whole rupees, half up', () => {
    const t = invoiceTotals([line(1005_00)], { ...rupee, tdsBps: 1000, tdsMode: 'show' });
    expect(t.tdsDeducted).toBe(101_00);
    expect(t.netReceivable).toBe(904_00);
  });
  it('the gross-up is the smallest whole rupee extra that leaves at least the price after TDS', () => {
    const ten = invoiceTotals([line(10_000_00)], { ...rupee, tdsBps: 1000, tdsMode: 'grossup' });
    expect(ten.tdsAdjusted).toBe(1111_00);
    expect(ten.total).toBe(11_111_00);
    expect(ten.tdsDeducted).toBe(1111_00);
    expect(ten.netReceivable).toBe(10_000_00);
    for (const bps of [100, 200, 500, 1000, 1500, 3000]) {
      for (const price of [1_00, 99_00, 1005_00, 7_777_00, 35_000_00, 1_23_457_00, 9_99_999_00]) {
        const doc = { ...rupee, tdsBps: bps, tdsMode: 'grossup' as const };
        const t = invoiceTotals([line(price)], doc);
        const takeOff = (a: number) => Math.floor((a * bps) / 1_000_000 + 0.5) * 100;
        expect(whole(t.tdsAdjusted)).toBe(true);
        expect(t.total - t.tdsDeducted).toBeGreaterThanOrEqual(price);
        // One rupee less would leave less than the price.
        if (t.tdsAdjusted > 0) expect(price + t.tdsAdjusted - 100 - takeOff(price + t.tdsAdjusted - 100)).toBeLessThan(price);
      }
    }
  });
  it('every amount on a rupee invoice is whole rupees, whatever was typed', () => {
    let seed = 7;
    const rand = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % n;
    };
    for (let k = 0; k < 300; k += 1) {
      const items = Array.from({ length: 1 + rand(4) }, () => line(rand(5_000_000), 1 + rand(9)));
      const doc: InvoiceDoc = { ...rupee, discountMode: (['none', 'flat', 'percent'] as const)[rand(3)]!, discountValue: rand(20_000), gstBps: [0, 500, 1200, 1800, 2800][rand(5)]!, gstSplit: rand(2) === 1, tdsBps: [0, 100, 200, 1000][rand(4)]!, tdsMode: (['none', 'grossup', 'show'] as const)[rand(3)]! };
      const t = invoiceTotals(items, doc);
      for (const v of Object.values(t)) expect(whole(v)).toBe(true);
      expect(t.total).toBe(t.taxable + t.gst + t.tdsAdjusted);
    }
  });
  it('the server keeps each unit cost and a flat discount whole', () => {
    const out = roundedInvoice([line(333350), line(10_00)], { ...rupee, discountMode: 'flat', discountValue: 2_50 });
    expect(out.items.map((i) => i.unitCents)).toEqual([333400, 10_00]);
    expect(out.doc.discountValue).toBe(3_00);
    const same = roundedInvoice([line(333350)], plain);
    expect(same.items[0]!.unitCents).toBe(333350);
    expect(same.doc).toBe(plain);
  });
});

describe('an older invoice reads exactly as before', () => {
  it('a stored doc without the key has none, and its sums keep the paise', () => {
    const old = parseInvoiceDoc({ title: 'Invoice', gstBps: 1800, gstSplit: true, tdsBps: 1000, tdsMode: 'grossup', discountMode: 'percent', discountValue: 333 });
    expect('round' in old).toBe(false);
    const items = [line(333333, 3)];
    const t = invoiceTotals(items, old);
    // The figures the calculator gave before the rule existed, to the paisa.
    expect(t.subtotal).toBe(999999);
    expect(t.discount).toBe(33300);
    expect(t.gst).toBe(174006);
    expect(t.cgst + t.sgst).toBe(t.gst);
    expect(t.cgst).toBe(87003);
    expect(invoiceLineCents(items[0]!, old)).toBe(999999);
  });
  it('the key is read back as stored, and only as "rupee"', () => {
    expect(parseInvoiceDoc({ round: 'rupee' }).round).toBe('rupee');
    expect(parseInvoiceDoc({ round: 'paise' }).round).toBeUndefined();
    expect(parseInvoiceDoc({}, rupee).round).toBe('rupee');
    expect(parseInvoiceDoc({ round: null }, rupee).round).toBeUndefined();
  });
  it('the text copy uses the same line amounts', () => {
    const text = invoiceAsText({ number: 'KR-1', ownerName: 'A', clientName: 'B', items: [line(333350, 3)], currency: 'INR', issueDate: '2026-11-29', dueDate: null, note: '', doc: rupee });
    expect(text).toContain('3 x ₹3,334 = ₹10,002');
  });
});

describe('the total in words', () => {
  it('names the rupees before the paise', () => {
    expect(amountInWords(500_25)).toBe('FIVE HUNDRED RUPEES AND TWENTY FIVE PAISE ONLY');
    expect(amountInWords(1_50)).toBe('ONE RUPEE AND FIFTY PAISE ONLY');
    expect(amountInWords(50)).toBe('FIFTY PAISE ONLY');
    expect(amountInWords(-500_25)).toBe('MINUS FIVE HUNDRED RUPEES AND TWENTY FIVE PAISE ONLY');
  });
  it('a whole amount reads as it always did', () => {
    expect(amountInWords(35_000_00)).toBe('THIRTY FIVE THOUSAND ONLY');
    expect(amountInWords(0)).toBe('ZERO ONLY');
  });
  it('other currencies name their own units', () => {
    expect(amountInWords(25_50, 'USD')).toBe('TWENTY FIVE DOLLARS AND FIFTY CENTS ONLY');
    expect(amountInWords(1_05, 'GBP')).toBe('ONE POUND AND FIVE PENCE ONLY');
    expect(amountInWords(10_25, 'EUR')).toBe('TEN EUROS AND TWENTY FIVE CENTS ONLY');
    expect(amountInWords(10_25, 'AED')).toBe('TEN DIRHAMS AND TWENTY FIVE FILS ONLY');
  });
  it('one paisa, cent or penny reads as one, as one rupee or dollar does', () => {
    expect(amountInWords(1_01, 'USD')).toBe('ONE DOLLAR AND ONE CENT ONLY');
    expect(amountInWords(1_01, 'GBP')).toBe('ONE POUND AND ONE PENNY ONLY');
    expect(amountInWords(1_01)).toBe('ONE RUPEE AND ONE PAISA ONLY');
    expect(amountInWords(1)).toBe('ONE PAISA ONLY');
    expect(amountInWords(1, 'EUR')).toBe('ONE CENT ONLY');
    expect(amountInWords(2_01, 'AED')).toBe('TWO DIRHAMS AND ONE FILS ONLY');
    expect(amountInWords(1_02, 'USD')).toBe('ONE DOLLAR AND TWO CENTS ONLY');
  });
});
