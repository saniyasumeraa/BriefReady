import React, { useState } from 'react';
import { Check, Copy, AlertCircle } from 'lucide-react';

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md';
  className?: string;
  onCopySuccess?: (label: string) => void;
  onCopyError?: (message: string) => void;
}

export async function copyToClipboard(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  if (!ok) {
    throw new Error('Clipboard permission denied.');
  }
}

export const CopyButton: React.FC<CopyButtonProps> = ({
  text,
  label = 'Copy',
  copiedLabel = 'Copied',
  variant = 'secondary',
  size = 'sm',
  className = '',
  onCopySuccess,
  onCopyError,
}) => {
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  const handleCopy = async () => {
    try {
      await copyToClipboard(text);
      setStatus('copied');
      onCopySuccess?.(label);
      setTimeout(() => setStatus('idle'), 2000);
    } catch {
      setStatus('error');
      onCopyError?.(
        'Unable to access clipboard. Please select and copy the text manually.'
      );
      setTimeout(() => setStatus('idle'), 2500);
    }
  };

  const baseStyles =
    'inline-flex items-center justify-center gap-1.5 font-medium rounded-[4px] transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A91A] disabled:opacity-50 disabled:cursor-not-allowed';

  const sizeStyles =
    size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm';

  const variantStyles =
    variant === 'primary'
      ? 'editorial-btn-primary font-semibold'
      : variant === 'ghost'
        ? 'text-[#5C574E] hover:text-[#111111] hover:bg-[#F2EDE2]'
        : 'editorial-btn-secondary font-medium';

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`${baseStyles} ${sizeStyles} ${variantStyles} ${className}`}
      aria-label={label}
    >
      {status === 'copied' ? (
        <>
          <Check className="w-3.5 h-3.5 text-[#2D6A4F]" />
          <span className="text-[#2D6A4F]">{copiedLabel}</span>
        </>
      ) : status === 'error' ? (
        <>
          <AlertCircle className="w-3.5 h-3.5 text-[#B83A2D]" />
          <span className="text-[#B83A2D]">Failed</span>
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
};
