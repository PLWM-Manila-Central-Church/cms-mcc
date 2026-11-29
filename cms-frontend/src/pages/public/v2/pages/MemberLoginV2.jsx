import { Link } from 'react-router-dom';
import PublicLayoutV2 from '../PublicLayoutV2';
import PageHeroV2 from '../blocks/PageHeroV2';
import IndexRow from '../blocks/IndexRow';

const PUBLIC_PAGES = [
  {
    title: 'Bible Seminar',
    desc: 'Explore five topics from the Bible and watch the adult sessions.',
    href: '/v2/bible-seminar',
  },
  {
    title: 'Sermons',
    desc: 'Watch recent messages and find the Sunday service series.',
    href: '/v2/sermon',
  },
  {
    title: 'World Mission',
    desc: 'Learn about the church’s mission across the Philippines.',
    href: '/v2/world-mission',
  },
  {
    title: 'Praise Night album',
    desc: 'Browse church photos by year and collection.',
    href: '/v2/album',
  },
];

export default function MemberLoginV2() {
  return (
    <PublicLayoutV2>
      <PageHeroV2
        title="Member login"
        deck="Member access is temporarily under development."
        breadcrumbs={[
          { label: 'Home', href: '/v2' },
          { label: 'Member login' },
        ]}
        action={
          <Link className="v2-btn v2-btn--primary" to="/v2">
            Return to Manila Central Church
          </Link>
        }
      />

      <section className="v2-section" aria-labelledby="v2-public-pages-heading">
        <div className="v2-wrap">
          <h2 id="v2-public-pages-heading">Explore the public pages</h2>
          <div className="v2-index-list v2-public-page-links">
            {PUBLIC_PAGES.map((page) => <IndexRow key={page.href} {...page} />)}
          </div>
        </div>
      </section>
    </PublicLayoutV2>
  );
}
