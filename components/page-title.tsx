import type { ComponentProps, ReactNode } from 'react';
import { DiscoveryIcon } from '@/components/site';
import styles from './page-title.module.css';

/** A shared visual heading for the course's three study tools. */
export function PageTitle({ icon, children }: {
  icon: ComponentProps<typeof DiscoveryIcon>['name'];
  children: ReactNode;
}) {
  return (
    <div className={styles.title} data-page-title>
      <span className={styles.icon} aria-hidden="true"><DiscoveryIcon name={icon} /></span>
      <h1 className={styles.heading}>{children}</h1>
    </div>
  );
}
