/** Injectable demo clock (America/Chicago context in tests). */
export function now(): Date {
  const env = process.env.DEMO_NOW;
  if (env) return new Date(env);
  return new Date();
}