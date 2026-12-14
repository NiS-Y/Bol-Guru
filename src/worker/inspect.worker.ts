import { inspect } from "./inspect";

self.onmessage = (event: MessageEvent<string>) => self.postMessage(inspect(event.data));
