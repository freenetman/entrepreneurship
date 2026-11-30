/** The approved mark is decorative when paired with the site's named home link. */
export function BrandMark() {
  return (
    <span aria-hidden="true" className="site-brand-mark">
      <img src="/brand/logo.svg" alt="" width={40} height={40} decoding="async" draggable={false} />
    </span>
  );
}
