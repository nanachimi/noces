import { getTranslations } from "next-intl/server";
import { mapUrls } from "../celebration";

/**
 * "Google Maps" and "Apple Maps" for a place: plain links in a new tab, nothing loaded from them on
 * our pages (no third-party request, nothing to declare on the privacy page).
 */
export async function MapLinks({ query, place, locale }: { query: string; place: string; locale: string }) {
  const t = await getTranslations({ locale, namespace: "content" });
  const urls = mapUrls(query);
  const links = [
    { key: "google", href: urls.google, app: t("maps.google") },
    { key: "apple", href: urls.apple, app: t("maps.apple") },
  ];
  return (
    <ul className="flex flex-wrap gap-2" data-testid="map-links">
      {links.map((link) => (
        <li key={link.key}>
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${t("maps.openIn", { place, app: link.app })} ${t("blocks.newTab")}`}
            className="inline-flex min-h-11 items-center rounded-full border border-border bg-surface px-4 text-sm font-semibold text-text hover:border-primary"
          >
            {link.app}
          </a>
        </li>
      ))}
    </ul>
  );
}
