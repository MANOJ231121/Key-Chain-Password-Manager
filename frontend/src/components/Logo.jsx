import logo from '../assets/logo.png';

export default function Logo({
  size = 40,
  showName = true,
  className = '',
  nameClassName = 'text-lg font-semibold tracking-[0.12em] text-[var(--text)]',
}) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <img
        src={logo}
        alt="Key-Chain logo"
        width={size}
        height={size}
        className="shrink-0 object-contain"
        style={{ width: size, height: size }}
        draggable={false}
      />
      {showName && <span className={nameClassName}>KEY-CHAIN</span>}
    </div>
  );
}
