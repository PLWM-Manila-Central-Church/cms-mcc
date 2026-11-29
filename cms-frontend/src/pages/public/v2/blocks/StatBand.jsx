export default function StatBand({ stats = [] }) {
  return (
    <ul className="v2-statband">
      {stats.map((stat) => (
        <li key={stat.label} className="v2-statband-cell">
          <span className="v2-statband-value">{stat.value}</span>
          <span className="v2-statband-label">{stat.label}</span>
        </li>
      ))}
    </ul>
  );
}
