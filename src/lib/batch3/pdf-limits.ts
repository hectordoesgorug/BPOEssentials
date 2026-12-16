import { MiB } from "./files";

export const pdfInspectionBudget = 32 * MiB;
export function pdfLimits(mobile: boolean) {
  return mobile
    ? { input:25*MiB,total:50*MiB,pages:150,output:50*MiB,pixels:10e6,side:4096 }
    : { input:50*MiB,total:100*MiB,pages:300,output:100*MiB,pixels:16e6,side:8192 };
}
