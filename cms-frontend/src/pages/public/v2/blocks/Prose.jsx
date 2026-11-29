export default function Prose({ children, className = '' }) {
  return <div className={`v2-prose ${className}`.trim()}>{children}</div>;
}
