import Link from 'next/link';

interface Props {
  title: string;
  description: string;
  filename?: string;
  actionLabel?: string;
  fileType: string;
  href: string;
}

export function DownloadCard({ title, description, filename, fileType, href, actionLabel }: Props) {
  return (
    <div className="library-download-card">
      <div className="library-download-document">
        {/* Doc icon */}
        <div className="library-download-icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary" aria-hidden>
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
        </div>
        <span className="library-download-format" dir="ltr">{fileType}</span>
      </div>
      <div className="library-download-copy"><h3>{title}</h3><p>{description}</p></div>
      {filename ? <a
        href={href}
        download={filename}
        aria-label={`دانلود ${title}`}
        className="library-download-action"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        دانلود
      </a> : <Link href={href} className="library-download-action" aria-label={(actionLabel ?? 'درخواست') + ' ' + title}>{actionLabel ?? 'درخواست'}</Link>}
    </div>
  );
}
