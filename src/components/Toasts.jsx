import { XIcon } from "./Icons";

/** Floating pill messages: success fades out by itself, errors stay until closed. */
export default function Toasts({ notice, error, onCloseError }) {
  if (!notice && !error) return null;
  return (
    <div className="toasts" aria-live="polite">
      {error && (
        <div className="toast toast-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={onCloseError} aria-label="Close message">
            <XIcon size={16} />
          </button>
        </div>
      )}
      {notice && (
        <div className="toast toast-success" role="status">
          <span>{notice}</span>
        </div>
      )}
    </div>
  );
}
