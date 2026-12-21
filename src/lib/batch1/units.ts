export const families = {
  Length: [["nm",1e-9],["µm",1e-6],["mm",.001],["cm",.01],["m",1],["km",1000],["in",.0254],["ft",.3048],["yd",.9144],["mi",1609.344],["nmi",1852]],
  Area: [["mm²",1e-6],["cm²",1e-4],["m²",1],["km²",1e6],["ha",10000],["in²",.0254**2],["ft²",.3048**2],["yd²",.9144**2],["ac",4046.8564224],["mi²",1609.344**2]],
  Volume: [["mL",.001],["L",1],["m³",1000],["tsp US",.00492892159375],["tbsp US",.01478676478125],["fl oz US",.0295735295625],["cup US",.2365882365],["pt US",.473176473],["qt US",.946352946],["gal US",3.785411784],["gal UK",4.54609],["in³",.016387064],["ft³",28.316846592]],
  Mass: [["mg",1e-6],["g",.001],["kg",1],["t",1000],["oz",.028349523125],["lb",.45359237],["st",6.35029318],["US ton",907.18474]],
  Temperature: [["°C",1],["°F",1],["K",1],["°R",1]],
  Speed: [["m/s",1],["km/h",1/3.6],["mph",.44704],["kn",1852/3600],["ft/s",.3048]],
  Time: [["ns",1e-9],["µs",1e-6],["ms",.001],["s",1],["min",60],["h",3600],["day",86400],["week",604800],["month (avg)",2629800],["year (avg)",31557600]],
  "Data Size": [["bit",1],["B",8],["KB",8000],["MB",8e6],["GB",8e9],["TB",8e12],["KiB",8192],["MiB",8388608],["GiB",8589934592],["TiB",8796093022208]],
  "Data Rate": [["bps",1],["kbps",1000],["Mbps",1e6],["Gbps",1e9],["B/s",8],["kB/s",8000],["MB/s",8e6],["GB/s",8e9]],
  "CSS Units": [["px",1],["rem",1],["em",1],["pt",96/72],["pc",16],["in",96],["cm",96/2.54],["mm",96/25.4]]
} satisfies Record<string, [string,number][]>;
export type Family = keyof typeof families;
const unitNames:Record<string,string>={
  nm:"Nanometer","µm":"Micrometer",mm:"Millimeter",cm:"Centimeter",m:"Meter",km:"Kilometer",in:"Inch",ft:"Foot",yd:"Yard",mi:"Mile",nmi:"Nautical mile",
  "mm²":"Square millimeter","cm²":"Square centimeter","m²":"Square meter","km²":"Square kilometer",ha:"Hectare","in²":"Square inch","ft²":"Square foot","yd²":"Square yard",ac:"Acre","mi²":"Square mile",
  mL:"Milliliter",L:"Liter","m³":"Cubic meter","tsp US":"Teaspoon (US)","tbsp US":"Tablespoon (US)","fl oz US":"Fluid ounce (US)","cup US":"Cup (US)","pt US":"Pint (US)","qt US":"Quart (US)","gal US":"Gallon (US)","gal UK":"Gallon (UK)","in³":"Cubic inch","ft³":"Cubic foot",
  mg:"Milligram",g:"Gram",kg:"Kilogram",t:"Metric tonne",oz:"Ounce",lb:"Pound",st:"Stone","US ton":"US short ton",
  "°C":"Celsius","°F":"Fahrenheit",K:"Kelvin","°R":"Rankine","m/s":"Meters per second","km/h":"Kilometers per hour",mph:"Miles per hour",kn:"Knot","ft/s":"Feet per second",
  ns:"Nanosecond","µs":"Microsecond",ms:"Millisecond",s:"Second",min:"Minute",h:"Hour",day:"Day",week:"Week","month (avg)":"Average month","year (avg)":"Average year",
  bit:"Bit",B:"Byte",KB:"Kilobyte",MB:"Megabyte",GB:"Gigabyte",TB:"Terabyte",KiB:"Kibibyte",MiB:"Mebibyte",GiB:"Gibibyte",TiB:"Tebibyte",
  bps:"Bits per second",kbps:"Kilobits per second",Mbps:"Megabits per second",Gbps:"Gigabits per second","B/s":"Bytes per second","kB/s":"Kilobytes per second","MB/s":"Megabytes per second","GB/s":"Gigabytes per second",
  px:"Pixel",rem:"Root em",em:"Element em",pt:"Point",pc:"Pica"
};
export function unitLabel(unit:string){return unitNames[unit]?`${unitNames[unit]} (${unit})`:unit;}
export function unitName(unit:string){return unitNames[unit]??unit;}
export function displayNumber(value:string){
  if(/[eE]/.test(value))return value;
  const [whole,fraction]=value.split(".");
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g,",")+(fraction===undefined?"":"."+fraction);
}
export function convertUnit(family: Family, value: number, from: string, to: string, root=16, element=16) {
  if (!Number.isFinite(value)) throw Error("Enter a finite number.");
  const units: [string,number][] = families[family];
  const factor = (unit: string) => {
    const found = units.find(([name]) => name === unit);
    if (!found) throw Error("Unknown unit.");
    if (family === "CSS Units" && (unit === "rem" || unit === "em")) {
      const size = unit === "rem" ? root : element;
      if (!Number.isFinite(size) || size <= 0) throw Error("Font sizes must be positive.");
      return size;
    }
    return found[1];
  };
  const a = factor(from), b = factor(to);
  let result: number;
  if (family === "Temperature") {
    const kelvin = from === "°C" ? value+273.15 : from === "°F" ? (value-32)*5/9+273.15 : from === "°R" ? value*5/9 : value;
    if (kelvin < -1e-12) throw Error("Temperature is below absolute zero.");
    result = to === "°C" ? kelvin-273.15 : to === "°F" ? (kelvin-273.15)*9/5+32 : to === "°R" ? kelvin*9/5 : kelvin;
  } else result = value * (a/b);
  if (!Number.isFinite(result)) throw Error("Conversion exceeds the supported range.");
  return Math.abs(result) < 1e-12 && family === "Temperature" ? 0 : result;
}
export function formatNumber(value: number) {
  if (!Number.isFinite(value)) throw Error("Result is outside the supported range.");
  if (!value) return "0";
  return Number(value.toPrecision(12)).toString();
}
export function convertBase(input: string, base: number) {
  if (![2,8,10,16,36].includes(base)) throw Error("Unsupported base.");
  const text = input.trim().toLowerCase();
  if (!text || text.length > 1024 || !/^[+-]?[0-9a-z]+$/.test(text)) throw Error("Enter an integer of up to 1,024 characters.");
  const negative = text[0] === "-";
  const digits = text.replace(/^[+-]/,"");
  let n=0n;
  for (const char of digits) {
    const digit = parseInt(char,36);
    if (digit >= base) throw Error("Invalid digit for the selected base.");
    n=n*BigInt(base)+BigInt(digit);
  }
  if (negative) n=-n;
  return [2,8,10,16,36].map(b => [b,n.toString(b)] as const);
}
