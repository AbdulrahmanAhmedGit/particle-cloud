import { Moon, Sun } from 'lucide-react';

export function ThemeToggle({ dark, label, onToggle }: {
  dark: boolean;
  label: string;
  onToggle: () => void;
}) {
  const Icon = dark ? Sun : Moon;
  return (
    <button type="button" className="header-language theme-toggle" aria-label={label}
      aria-pressed={dark} title={label} onClick={onToggle}>
      <Icon size={18} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
