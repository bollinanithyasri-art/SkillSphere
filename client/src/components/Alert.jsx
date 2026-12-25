import { AlertCircleIcon, CheckCircleIcon, CloseIcon, InfoIcon } from './Icons';

export default function Alert({ type = 'info', message, onClose, className = '' }) {
  if (!message) return null;

  const Icon =
    type === 'error'
      ? AlertCircleIcon
      : type === 'success'
      ? CheckCircleIcon
      : InfoIcon;

  return (
    <div className={`alert alert-${type} ${className}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon size={17} />
      <span>{message}</span>
      {onClose && (
        <button type="button" className="alert-close" onClick={onClose} aria-label="Dismiss message">
          <CloseIcon size={15} />
        </button>
      )}
    </div>
  );
}
