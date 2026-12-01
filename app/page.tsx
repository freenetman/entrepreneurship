import Link from 'next/link';
import { DiscoveryIcon, MemorialBanner } from '@/components/site';

const learningRoutes = [
  { id: 'discover', range: '۱ تا ۴', title: 'شناخت و طراحی', description: 'مسیر خودتان، فرصت و مدل کسب‌وکار', icon: 'discover' as const, tone: 'blue' },
  { id: 'market', range: '۵ تا ۸', title: 'بازار و تصمیم‌های مسئولانه', description: 'رقابت، حقوق، اخلاق و فروش', icon: 'market' as const, tone: 'teal' },
  { id: 'resources', range: '۹ تا ۱۲', title: 'روابط، پول و نوآوری', description: 'منابعی که ایده را به عمل می‌رسانند', icon: 'resources' as const, tone: 'amber' },
  { id: 'grow', range: '۱۳ تا ۱۶', title: 'حفاظت، اداره و رشد', description: 'از دارایی‌ها تا برنامه کسب‌وکار', icon: 'grow' as const, tone: 'violet' },
];

export default function HomePage() {
  return (
    <div className="discovery-page">
      <section className="discovery-hero" aria-labelledby="home-title">
        <div className="discovery-hero-copy">
          <p className="discovery-eyebrow">کارآفرینی، از شناخت تا عمل</p>
          <h1 id="home-title">از [سوال|مشکل] شروع کنید.<br /><span>به [تصمیم|راه‌حل] برسید.</span></h1>
          <p className="discovery-intro">فرصت را بشناسید، فرض‌هایتان را بیازمایید و برای کسب‌وکارتان تصمیم بگیرید. خودآموز فارسی و کاربردی؛ با درس، مثال و تمرین.</p>
          <div className="discovery-actions">
            <Link className="discovery-button" href="/course/chapter-01">شروع از فصل اول</Link>
            <Link className="discovery-button discovery-button-secondary" href="/course">دیدن مسیر دوره</Link>
          </div>
          <p className="discovery-access-note">رایگان و بدون ثبت‌نام · با سرعت خودتان یاد بگیرید</p>
        </div>
        <figure className="discovery-workshop">
          <img src="/learning-studio.webp" width="1200" height="800" fetchPriority="high" alt="دفتر باز، نمونه بسته‌بندی، پارچه و ابزار ساده برای آزمودن یک ایده کسب‌وکار" />
          <figcaption>
            <span className="discovery-workshop-icon"><DiscoveryIcon name="practice" /></span>
            <span><strong>کارگاه یادگیری شما</strong><span>بخوانید، امتحان کنید، تصمیم بگیرید.</span></span>
          </figcaption>
        </figure>
      </section>

      <section className="discovery-tools" aria-labelledby="tools-title">
        <div className="discovery-section-heading"><div><p className="discovery-eyebrow">یادگیری را به کار بگیرید</p><h2 id="tools-title">قدم بعدی شما چیست؟</h2></div></div>
        <div className="discovery-tool-grid">
          <Link href="/workbook" className="discovery-tool" data-tone="teal"><span className="discovery-tool-icon"><DiscoveryIcon name="practice" /></span><span><strong>روی ایده‌ام کار می‌کنم</strong><span>دفتر تمرین و پروژه‌های کاربردی</span></span><span className="discovery-tool-label">تمرین</span></Link>
          <Link href="/my-learning" className="discovery-tool" data-tone="blue"><span className="discovery-tool-icon"><DiscoveryIcon name="progress" /></span><span><strong>مطالعه‌ام را ادامه می‌دهم</strong><span>درس‌ها و پیشرفت ثبت‌شده من</span></span><span className="discovery-tool-label">ادامه</span></Link>
          <Link href="/library" className="discovery-tool" data-tone="violet"><span className="discovery-tool-icon"><DiscoveryIcon name="book" /></span><span><strong>دنبال یک منبع می‌گردم</strong><span>کتاب، واژه‌نامه و منابع مطالعه</span></span><span className="discovery-tool-label">کتابخانه</span></Link>
        </div>
      </section>

      <section className="discovery-route-section" aria-labelledby="route-title">
        <div className="discovery-section-heading"><div><p className="discovery-eyebrow">نقشه یادگیری</p><h2 id="route-title">شانزده فصل، چهار ایستگاه</h2></div><Link href="/course" className="discovery-text-link">همه فصل‌ها</Link></div>
        <div className="discovery-route-map">
          {learningRoutes.map((route) => <Link key={route.id} href={`/course#${route.id}`} className="discovery-route" data-tone={route.tone}>
            <div className="discovery-route-top"><span className="discovery-route-icon"><DiscoveryIcon name={route.icon} /></span><span>فصل‌های {route.range}</span></div>
            <h3>{route.title}</h3><p>{route.description}</p>
          </Link>)}
        </div>
      </section>
      <div className="discovery-memorial"><MemorialBanner /></div>
    </div>
  );
}
