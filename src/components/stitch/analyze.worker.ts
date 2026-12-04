/// <reference lib="webworker" />
import { analyze } from '../../long-stitch/pipeline.mjs';
self.onmessage = async ({ data }) => {
  try {
    const result = await analyze(data, { onProgress: (progress: unknown) => self.postMessage({ type: 'progress', progress }) });
    self.postMessage({ type: 'result', result });
  } catch (error) {
    self.postMessage({ type: 'error', message: error instanceof Error ? error.message : 'Could not match these screenshots.' });
  }
};
