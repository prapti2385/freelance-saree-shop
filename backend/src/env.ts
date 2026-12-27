import 'dotenv/config';

// The shop operates in India. Keep date buckets aligned to IST unless overridden.
if (!process.env.TZ) process.env.TZ = 'Asia/Kolkata';
