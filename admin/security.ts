const LOCAL_NAMES = ['127.0.0.1', 'localhost'];

/**
 * The tool has no login, so other websites open in the same browser must not be
 * able to use it. Checking Host stops DNS rebinding, and Origin must be the tool
 * itself. Browsers leave Origin out of ordinary page loads.
 */
export function isLocalRequest(host: string | undefined, origin: string | undefined): boolean {
  const name = host?.replace(/:\d+$/, '');
  if (!name || !LOCAL_NAMES.includes(name)) return false;
  return origin === undefined || origin === `http://${host}`;
}
