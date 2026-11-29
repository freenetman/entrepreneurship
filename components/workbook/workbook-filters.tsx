'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useCallback } from 'react';

interface Props {
  total: number;
  filtered: number;
}

export function WorkbookFilters({ total, filtered }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const category = searchParams.get('category') ?? 'all';
  const chapter = searchParams.get('chapter') ?? '';
  const q = searchParams.get('q') ?? '';

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.delete('page');
      if (value) params.set(key, value);
      else params.delete(key);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [router, pathname, searchParams]
  );

  function westernToPersian(num: number): string {
    return String(num).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]);
  }

  const categories = [
    { value: 'all', label: 'همه' },
    { value: 'core', label: 'ضروری' },
    { value: 'advanced', label: 'تکمیلی' },
    { value: 'optional', label: 'اختیاری' },
  ];

  return (
    <div className="mb-6 space-y-4">
      {/* Stats */}
      <p className="text-sm text-muted-foreground">
        {westernToPersian(filtered)} از {westernToPersian(total)} برگه
      </p>

      {/* Category filter */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="فیلتر دسته‌بندی">
        {categories.map((cat) => (
          <button
            key={cat.value}
            aria-pressed={category === cat.value}
            onClick={() => update('category', cat.value === 'all' ? '' : cat.value)}
            className={`min-h-11 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              category === cat.value || (cat.value === 'all' && !searchParams.get('category'))
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary text-muted-foreground hover:bg-secondary/80 hover:text-foreground'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        {/* Chapter filter */}
        <select
          value={chapter}
          onChange={(e) => update('chapter', e.target.value)}
          className="min-h-11 rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          aria-label="فیلتر فصل"
        >
          <option value="">همه فصل‌ها</option>
          {Array.from({ length: 16 }, (_, i) => i + 1).map((n) => (
            <option key={n} value={String(n)}>
              فصل {westernToPersian(n)}
            </option>
          ))}
        </select>

        {/* Text search */}
        <input
          type="search"
          value={q}
          onChange={(e) => update('q', e.target.value)}
          placeholder="جستجو در برگه‌ها..."
          className="min-h-11 flex-1 min-w-48 rounded-lg border border-border bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          aria-label="جستجو"
        />
      </div>
    </div>
  );
}
