/**
 * Taptile's social accounts — the one place the handles live.
 *
 * The footer, the phone menu and the "you are on the list" card all read
 * from here, and index.html repeats the same three URLs in its JSON-LD so
 * search engines tie the accounts to the site. Change a handle here and in
 * index.html, nowhere else.
 *
 * The links are the platform names in plain text, with no glyphs: no
 * third-party logos or icons on the site (CEO logo status, 8 Dec 2026).
 */
export interface Social {
  name: string;
  handle: string;
  url: string;
}

export const SOCIALS: Social[] = [
  { name: 'Instagram', handle: '@trytaptile', url: 'https://www.instagram.com/trytaptile/' },
  { name: 'TikTok', handle: '@taptile0', url: 'https://www.tiktok.com/@taptile0' },
  { name: 'YouTube', handle: '@trytaptile', url: 'https://www.youtube.com/@trytaptile' },
];

/** A row of text links, one per platform. */
export function SocialIcons({ className = '' }: { className?: string }) {
  return (
    <ul className={`socials ${className}`}>
      {SOCIALS.map((social) => (
        <li key={social.name}>
          <a
            href={social.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Taptile on ${social.name} (${social.handle})`}
            title={`${social.name} · ${social.handle}`}
          >
            {social.name}
          </a>
        </li>
      ))}
    </ul>
  );
}
