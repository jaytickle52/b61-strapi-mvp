import Link from "next/link";

/** A row of filters over a list page: each is an ordinary link, so it works without JavaScript and can be shared. */
export default function FilterChips({ label, chips }: { label: string; chips: { href: string; label: string; on: boolean }[] }) {
  return (
    <nav aria-label={label}>
      <ul className="b61-chips">
        {chips.map((c) => (
          <li key={c.href}>
            <Link href={c.href} aria-current={c.on ? "page" : undefined} className="b61-chip" scroll={false}>
              {c.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
