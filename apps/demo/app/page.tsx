import { celebrationsFor, monogram, pickText } from "@noces/core/config";
import { wedding } from "@/wedding.config";

/*
 * Phase 0 placeholder: proves that the app reads its wedding configuration through @noces/core.
 * Access codes, languages and the real pages arrive with phase 1.
 */
export default function Home() {
  const locale = wedding.locales.default;
  const [a, b] = wedding.couple.partners;
  return (
    <main style={{ fontFamily: "system-ui, sans-serif", maxWidth: 640, margin: "4rem auto", padding: "0 1rem" }}>
      <p aria-hidden="true">{monogram(wedding)}</p>
      <h1>
        {a.firstName} &amp; {b.firstName}
      </h1>
      <ul data-testid="celebrations">
        {celebrationsFor(wedding, "everyone").map((c) => (
          <li key={c.id}>
            {pickText(c.title, locale, wedding.locales.default)} · {c.date} · {c.venue.city}
          </li>
        ))}
      </ul>
    </main>
  );
}
