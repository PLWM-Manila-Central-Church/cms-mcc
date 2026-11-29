export default function GlassPanel({
  tone = 'dark',
  as: Tag = 'div',
  className = '',
  children,
  ...rest
}) {
  const toneClass = tone === 'light' ? 'glass-light' : 'glass-dark';
  const classes = [toneClass, className].filter(Boolean).join(' ');
  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  );
}
