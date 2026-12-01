import { createTilawa } from "@tilawa/core/web";

let engine;
let session;
let unsubscribe;

async function handle({ type, passage, sampleRate, samples, base }) {
  switch (type) {
    case "load": {
      const storage = { get: async () => null, put: async () => {}, delete: async () => {}, keys: async () => [] };
      engine = await createTilawa({
        tier: "lite",
        threads: 1,
        assetBase: new URL("engine/", base).href,
        wasmPaths: new URL("ort/", base).href,
        recordEvidence: false,
        storage
      });
      postMessage({ type: "ready" });
      break;
    }
    case "start": {
      const policy = { confirm: { after: "next-word" } };
      session = passage ? engine.startMemorization(passage, policy) : engine.startFreeRecitation(policy);
      unsubscribe = session.subscribe((event) => {
        if (event.type === "position" || event.type === "checker") postMessage({ type: "event", event });
      });
      postMessage({ type: "started" });
      break;
    }
    case "audio":
      try {
        await session?.pushAudio(samples, sampleRate);
      } finally {
        postMessage({ type: "ack" });
      }
      break;
    case "stop":
      try {
        await session?.end();
      } finally {
        clearSession();
      }
      postMessage({ type: "finished" });
      break;
  }
}

function clearSession() {
  unsubscribe?.();
  session?.dispose();
  unsubscribe = undefined;
  session = undefined;
}

let queue = Promise.resolve();
self.onmessage = ({ data }) => {
  queue = queue.then(() => handle(data)).catch(() => {
    clearSession();
    postMessage({ type: "failed", stage: data.type });
  });
};
