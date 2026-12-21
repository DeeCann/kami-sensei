export const logger = {
  info(msg: string) {
    console.log(`[${ts()}] ℹ️  ${msg}`);
  },
  step(msg: string) {
    console.log(`\n[${ts()}] ▶ ${msg}`);
  },
  ok(msg: string) {
    console.log(`[${ts()}] ✅ ${msg}`);
  },
  warn(msg: string) {
    console.warn(`[${ts()}] ⚠️  ${msg}`);
  },
  error(msg: string) {
    console.error(`[${ts()}] ❌ ${msg}`);
  },
};

function ts(): string {
  const now = new Date();
  return now.toTimeString().slice(0, 8);
}
