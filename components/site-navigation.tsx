'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const links = [
  { href: '/', label: 'خانه', description: 'آشنایی با دوره و شروع یادگیری' },
  { href: '/course', label: 'مسیر دوره', description: 'فصل‌ها و درس‌ها' },
  { href: '/workbook', label: 'دفتر تمرین', description: 'از خواندن به عمل' },
  { href: '/library', label: 'کتابخانه', description: 'دانلود کتاب و دفتر تمرین، منابع و واژه‌نامه' },
  { href: '/my-learning', label: 'پیشرفت من', description: 'ادامه مسیر یادگیری' },
  { href: '/memorial/', label: 'یادبود', description: 'یادداشت یادبود' },
];

export function SiteNavigation() {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setExpanded(false); }, [pathname]);

  useEffect(() => {
    if (!expanded) return;
    panelRef.current?.querySelector<HTMLAnchorElement>('a')?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setExpanded(false);
        triggerRef.current?.focus();
      }
    }
    function onPointerDown(event: PointerEvent) {
      if (!shellRef.current?.contains(event.target as Node)) setExpanded(false);
    }
    function onResize() {
      if (window.matchMedia('(min-width: 960px)').matches) setExpanded(false);
    }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);
    };
  }, [expanded]);

  return (
    <div ref={shellRef} className="site-navigation-shell" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setExpanded(false);
    }}>
      <button ref={triggerRef} type="button" className="site-icon-button site-menu-trigger"
        aria-label={expanded ? 'بستن منوی اصلی' : 'باز کردن منوی اصلی'}
        aria-expanded={expanded} aria-controls="site-navigation-panel"
        onClick={() => setExpanded((value) => !value)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          {expanded ? <path d="m6 6 12 12M6 18 18 6" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
        </svg>
      </button>
      <div ref={panelRef} id="site-navigation-panel" className="site-navigation-panel" data-open={expanded}>
        <p className="site-menu-heading">کجا می‌خواهید بروید؟</p>
        <nav aria-label="ناوبری اصلی" className="site-navigation">
          {links.map((link) => {
            const normalizedHref = link.href.replace(/\/$/, '') || '/';
            const active = pathname === normalizedHref || pathname === link.href
              || (normalizedHref !== '/' && pathname.startsWith(`${normalizedHref}/`));
            return <Link key={link.href} href={link.href} aria-current={active ? 'page' : undefined}
              className={`site-navigation-link${link.href === '/memorial/' ? ' site-navigation-link-memorial' : ''}`} onClick={() => setExpanded(false)}>
              <span>{link.label}</span><small>{link.description}</small>
            </Link>;
          })}
        </nav>
      </div>
    </div>
  );
}
