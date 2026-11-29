export default function ImageTextRow({ image, title, body, flip = false }) {
  return (
    <div className={`v2-imgtext${flip ? ' v2-imgtext--flip' : ''}`}>
      <figure className="v2-imgtext-media">
        <img
          src={image.src}
          width={image.width}
          height={image.height}
          alt={image.alt}
          loading="lazy"
          decoding="async"
        />
      </figure>
      <div className="v2-imgtext-body">
        <h3>{title}</h3>
        {body && <p>{body}</p>}
      </div>
    </div>
  );
}
