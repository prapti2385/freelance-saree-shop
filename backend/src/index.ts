import './env';
import { createApp } from './app';
import { storageMode } from './lib/storage';

// Use API_PORT when set, then PORT. Fall back to 4000 if the value is missing or not usable
// (some hosting runners export PORT=0 to ask apps to pick a random port).
const requestedPort = Number(process.env.API_PORT ?? process.env.PORT);
const port = Number.isInteger(requestedPort) && requestedPort > 0 && requestedPort < 65536 ? requestedPort : 4000;
const host = process.env.HOST?.trim() || '0.0.0.0';
const app = createApp();

app.listen(port, host, () => {
  console.log(`SareeFlow API listening on http://${host}:${port}`);
  console.log(`Image storage: ${storageMode === 'cloudinary' ? 'Cloudinary' : 'local disk (backend/uploads)'}`);
});
