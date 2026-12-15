export const minorUnits=Object.freeze({
  PHP: 2, USD: 2, EUR: 2, GBP: 2, JPY: 0, KRW: 0, AUD: 2, CAD: 2, NZD: 2, KWD: 3, MYR: 2, THB: 2, IDR: 2, VND: 0, INR: 2, CNY: 2, HKD: 2, SGD: 2, AED: 2, BHD: 3
});
export type Currency = keyof typeof minorUnits;
export type InvoiceLine = { description: string; quantity: string; unitPrice: string };
export type InvoiceAmounts = { currency?: Currency; items: InvoiceLine[]; discount?: {kind: "fixed" | "percent"; value: string}; tax?: string };
const inputScale=10_000n;
const maxTotalMinor=999_999_999_999n;
const parse=(text: string, maxDigits: number, field: string)=>{
  if(typeof text!=="string" || text.length>maxDigits+5 || !/^\d+(?:\.\d{1,4})?$/.test(text))throw Error(field+" needs a nonnegative decimal with up to four decimal places");
  const [whole,fraction=""]=text.split(".");
  if(whole.length>maxDigits)throw Error(field+" exceeds the input bound");
  return BigInt(whole)*inputScale+BigInt(fraction.padEnd(4,"0"));
};
export function roundDivide(n: bigint, d: bigint): bigint {
  if(d<=0n)throw Error("Positive denominator required");
  if(n<0n)return -roundDivide(-n,d);
  return n/d+(n%d*2n>=d?1n:0n);
}
function percent(raw: string, field: string){
  const scaled=parse(raw,3,field);
  if(scaled>100n*inputScale)throw Error(field+" cannot exceed 100%");
  return scaled;
}
export function invoiceTotals({currency="PHP",items,discount={kind:"fixed",value:"0"},tax="0"}: InvoiceAmounts){
  if(!Object.hasOwn(minorUnits,currency))throw Error("Unsupported currency");
  if(!Array.isArray(items)||items.length<1||items.length>100)throw Error("Use 1 to 100 line items");
  const minor=minorUnits[currency],factor=10n**BigInt(minor);
  const lines=items.map((item,i)=>roundDivide(parse(item.quantity,6,"Quantity "+(i+1))*
      parse(item.unitPrice,9,"Unit price "+(i+1))*factor,inputScale**2n));
  const subtotal=lines.reduce((sum,n)=>sum+n,0n);
  if(subtotal>maxTotalMinor)throw Error("Subtotal exceeds the invoice bound");
  let discountMinor;
  if(discount.kind==="percent")discountMinor=roundDivide(subtotal*percent(discount.value,"Discount"),100n*inputScale);
  else if(discount.kind==="fixed"){
    const amount=parse(discount.value,12,"Discount");
    if(amount*factor>subtotal*inputScale)throw Error("Discount exceeds subtotal");
    discountMinor=roundDivide(amount*factor,inputScale);
  } else throw Error("Unsupported discount kind");
  const taxable=subtotal-discountMinor;
  const taxMinor=roundDivide(taxable*percent(tax,"Tax"),100n*inputScale);
  const total=taxable+taxMinor;
  if(total>maxTotalMinor)throw Error("Total exceeds the invoice bound");
  return {currency,minor,lines,subtotal,discount:discountMinor,taxable,tax:taxMinor,total};
}
export function moneyOrCode(n: bigint, minor: number, code?: string){
  const raw=n.toString().padStart(minor+1,"0");
  const amount=minor?raw.slice(0,-minor)+"."+raw.slice(-minor):raw;
  return code?code+" "+amount:amount;
}

