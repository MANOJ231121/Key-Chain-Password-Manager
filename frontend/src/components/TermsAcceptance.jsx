import { useState } from 'react';
import { FileText, ShieldCheck } from 'lucide-react';

export default function TermsAcceptance({ busy = false, error = '', onAccept }) {
  const [accepted, setAccepted] = useState(false);

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] p-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-xl bg-[var(--accent-soft)] p-2 text-[var(--accent)]">
          <FileText size={18} />
        </div>
        <div>
          <h2 className="text-base font-semibold text-[var(--text)]">Terms &amp; Conditions</h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            Please read and accept these terms before creating your vault.
          </p>
        </div>
      </div>

      <div className="mt-4 max-h-64 space-y-3 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--field)] p-4 text-[11px] leading-relaxed text-[var(--muted)]">
        <p>
          <span className="font-semibold text-[var(--text)]">Local storage only.</span> Key-Chain stores your
          vault on this device. Your credentials and notes are never uploaded to a server or cloud service.
        </p>
        <p>
          <span className="font-semibold text-[var(--text)]">Your master password.</span> The master password
          protects your vault. It is not stored anywhere and cannot be recovered without your recovery key.
        </p>
        <p>
          <span className="font-semibold text-[var(--text)]">Recovery key.</span> A recovery key will be
          generated next and shown only once. Download the PDF and store it somewhere safe, separate from this
          device.
        </p>
        <p>
          <span className="font-semibold text-[var(--text)]">No recovery without the key.</span> If you lose
          both your master password and your recovery key, your vault cannot be recovered by anyone, including
          the developers.
        </p>
        <p>
          <span className="font-semibold text-[var(--text)]">Your responsibility.</span> You are responsible
          for keeping backups of your recovery document and for the security of this device.
        </p>
        <p>
          <span className="font-semibold text-[var(--text)]">No warranty.</span> This application is provided
          as-is, without warranty of any kind. Use it at your own risk.
        </p>
      </div>

      <label className="mt-4 flex items-start gap-3 text-xs text-[var(--text)]">
        <input
          type="checkbox"
          checked={accepted}
          disabled={busy}
          onChange={(event) => setAccepted(event.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
        />
        <span>I have read and accept the Terms &amp; Conditions.</span>
      </label>

      {error && (
        <p className="mt-3 rounded-lg border border-[var(--danger)]/35 bg-[var(--danger-soft)] px-3 py-2 text-[11px] text-[var(--danger)]">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={onAccept}
        disabled={!accepted || busy}
        className="kc-btn-primary mt-4 w-full py-3"
      >
        <ShieldCheck size={14} />
        {busy ? 'Please wait...' : 'Accept and continue'}
      </button>
    </div>
  );
}
