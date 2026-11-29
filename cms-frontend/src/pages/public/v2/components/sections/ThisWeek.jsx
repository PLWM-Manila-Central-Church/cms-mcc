import ServiceRow from '../ServiceRow';
import { CONTACT, SERVICES } from '../../content';

export default function ThisWeek() {
  return (
    <section className="v2-visit" id="service-times" aria-labelledby="v2-week-heading">
      <h2 id="v2-week-heading">Service times</h2>
      <div className="v2-visit-contact">
        <address className="v2-visit-address">{CONTACT.address}</address>
        <a className="v2-text-link" href={`tel:${CONTACT.tel}`}>{CONTACT.phone}</a>
      </div>
      <ul className="v2-service-list">
        {SERVICES.map((service) => (
          <ServiceRow key={service.time} service={service} />
        ))}
      </ul>
    </section>
  );
}
