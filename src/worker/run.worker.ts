import { session, type Request } from "./session";

const receive = session(message => self.postMessage(message));
self.onmessage = (event: MessageEvent<Request>) => receive(event.data);
