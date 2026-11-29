export default function ServiceRow({ service }) {
  return (
    <li className="v2-service">
      <span className="v2-service-time">{service.time}</span>
      <span className="v2-service-body">
        <strong className="v2-service-title">{service.title}</strong>
        <span className="v2-service-meta">
          <span className="v2-service-pastor">{service.pastor}</span>
          <span aria-hidden="true"> · </span>
          <span>{service.loc}</span>
        </span>
      </span>
    </li>
  );
}
