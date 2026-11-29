import { useId, useLayoutEffect, useRef } from 'react';

export default function Modal({
  title,
  summary,
  onDismiss,
  onEscape = onDismiss,
  onKeyDown,
  returnFocus,
  className = '',
  children,
}) {
  const titleId = useId();
  const dialog = useRef(null);
  const closeButton = useRef(null);

  useLayoutEffect(() => {
    const element = dialog.current;
    const trigger = returnFocus ?? document.activeElement;
    const root = document.documentElement;
    const previousOverflow = root.style.overflowY;
    const body = document.body;
    const previousPadding = body.style.paddingInlineEnd;
    const gutter = root.clientWidth > 0 ? window.innerWidth - root.clientWidth : 0;
    if (gutter > 0) {
      const padding = parseFloat(getComputedStyle(body).paddingInlineEnd) || 0;
      body.style.paddingInlineEnd = (padding + gutter) + 'px';
    }

    if (typeof element.showModal === 'function') {
      element.showModal();
    } else {
      element.setAttribute('open', '');
    }
    root.style.overflowY = 'hidden';
    closeButton.current?.focus({ preventScroll: true });

    return () => {
      if (element.open && typeof element.close === 'function') element.close();
      else element.removeAttribute('open');
      root.style.overflowY = previousOverflow;
      body.style.paddingInlineEnd = previousPadding;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [returnFocus]);

  function handleKeys(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onEscape();
    } else {
      onKeyDown?.(event);
    }
  }

  return (
    <dialog
      ref={dialog}
      className={`v2-dialog ${className}`.trim()}
      aria-labelledby={titleId}
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        onEscape();
      }}
      onKeyDown={handleKeys}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
    >
      <header className="v2-dialog-head">
        <div>
          <h2 id={titleId}>{title}</h2>
          {summary && <p>{summary}</p>}
        </div>
        <button ref={closeButton} type="button" className="v2-dialog-close" onClick={onDismiss}>
          Close
        </button>
      </header>
      {children}
    </dialog>
  );
}
