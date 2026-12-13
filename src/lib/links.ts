/** The main KickOff Arena site (players, organizers and the Admin area). */
// Set NEXT_PUBLIC_MAIN_SITE_URL in Vercel when the site moves to a custom domain.
export const MAIN_SITE_URL = (
  process.env.NEXT_PUBLIC_MAIN_SITE_URL ||
  (process.env.NODE_ENV === "production" ? "https://efootball-frontend-sigma.vercel.app" : "http://localhost:3000")
).replace(/\/$/, "");

/** Opens a notification/app link: console pages in-app, everything else on the main site. */
export function openLink(router: { push: (href: string) => void }, link: string) {
  if (link.startsWith("/super-admin")) router.push(link);
  else window.location.href = `${MAIN_SITE_URL}${link.startsWith("/") ? link : `/${link}`}`;
}
