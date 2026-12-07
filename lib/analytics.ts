/** Only named site interactions are sent. Visiting a preview never counts. */
export function trackVisit(path: string, title: string) {
  const site = import.meta.env.VITE_GOATCOUNTER_SITE;
  if (!site || !/^[a-z0-9][a-z0-9-]*$/.test(site)) return;
  if (location.hostname !== 'zyy713.github.io' || !location.pathname.startsWith('/firefly-isle/')) return;
  if (navigator.doNotTrack === '1' || navigator.webdriver) return;

  const url = new URL('https://' + site + '.goatcounter.com/count');
  url.search = new URLSearchParams({
    p: path, t: title, e: path.startsWith('/') ? '0' : '1', rnd: String(Math.random())
  }).toString();
  void fetch(url, {
    mode: 'no-cors', credentials: 'omit', referrerPolicy: 'strict-origin',
    keepalive: true, cache: 'no-store'
  }).catch(() => {});
}
