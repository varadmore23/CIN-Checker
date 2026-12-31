import { createApp } from '../server.js';

// Reuse the in-memory register across requests on a warm instance.
const app = createApp({ trustProxy: true });

export default function handler(req, res) {
  app.emit('request', req, res);
}
