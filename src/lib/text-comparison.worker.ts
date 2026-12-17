import { compareText, type ComparisonOptions } from "./text-comparison";

self.onmessage = (event: MessageEvent<{ original: string; modified: string; options: ComparisonOptions }>) => {
  try {
    const { original, modified, options } = event.data;
    self.postMessage({ result: compareText(original, modified, options) });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : "Comparison failed." });
  }
};
