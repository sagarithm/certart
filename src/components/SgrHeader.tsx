import Link from 'next/link';
import { SGR_SITE } from '@/lib/tokens';
import { SgrDecodeLink, SgrDecodeText } from '@/components/SgrDecodeText';

interface SgrHeaderProps {
  author?: boolean;
}

export function SgrHeader({ author = true }: SgrHeaderProps) {
  return (
    <header className="sgr-header">
      <Link href="/">
        <SgrDecodeLink className="sgr-mono">{`← ${SGR_SITE.name}`}</SgrDecodeLink>
      </Link>
      {author ? (
        <a href={SGR_SITE.authorUrl} target="_blank" rel="noopener noreferrer">
          <SgrDecodeLink className="sgr-mono">{`BY ${SGR_SITE.brand.toUpperCase()} ↗`}</SgrDecodeLink>
        </a>
      ) : (
        <SgrDecodeText className="sgr-mono">{SGR_SITE.copyright}</SgrDecodeText>
      )}
    </header>
  );
}
