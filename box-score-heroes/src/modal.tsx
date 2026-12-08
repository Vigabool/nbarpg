import { useEffect, useRef, type ReactNode } from 'react';

/** A pop-up: a title, a Close button and a body that starts at the top when the title changes. */
export function ModalShell(props: { title: string; onClose: () => void; children: ReactNode; actions?: ReactNode }) {
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    body.current?.scrollTo(0, 0);
  }, [props.title]);
  return (
    <div className="modal-back" onClick={props.onClose}>
      <div className="modal" ref={body} role="dialog" aria-label={props.title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{props.title}</h2>
          <span className="row buildbtns">
            {props.actions}
            <button className="btn quiet" onClick={props.onClose}>
              Close
            </button>
          </span>
        </div>
        {props.children}
      </div>
    </div>
  );
}
