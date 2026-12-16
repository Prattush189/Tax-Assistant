import { Menu, Minus, Moon, Sun, X } from 'lucide-react';
import { postToParent } from '../../lib/pluginProtocol';
import { Brand } from './Brand';

interface HeaderProps {
  isPluginMode: boolean;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  onOpenSidebar: () => void;
}

export function ThemeButton({ isDarkMode, onToggleTheme }: Pick<HeaderProps, 'isDarkMode' | 'onToggleTheme'>) {
  const Icon = isDarkMode ? Sun : Moon;
  const label = isDarkMode ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <button onClick={onToggleTheme} aria-label={label} title={label}
      className="grid size-10 place-items-center rounded-lg text-white/85 hover:bg-white/10 hover:text-rail-accent">
      <Icon className="size-[18px]" />
    </button>
  );
}

export function Header({ isPluginMode, isDarkMode, onToggleTheme, onOpenSidebar }: HeaderProps) {
  return (
    <header className={`flex shrink-0 items-center gap-2 bg-rail px-3 text-white ${isPluginMode ? 'h-12' : 'h-14 lg:hidden'}`}>
      {!isPluginMode && (
        <button onClick={onOpenSidebar} aria-label="Open menu" aria-controls="workspace-sidebar"
          className="grid size-10 place-items-center rounded-lg hover:bg-white/10">
          <Menu className="size-5" />
        </button>
      )}
      <Brand className="mr-auto text-base" />
      <ThemeButton isDarkMode={isDarkMode} onToggleTheme={onToggleTheme} />
      {isPluginMode && (
        <>
          <button onClick={() => postToParent({ type: 'MINIMIZE_PLUGIN' })} aria-label="Minimize"
            className="rounded-lg p-2 hover:bg-white/10"><Minus className="size-4" /></button>
          <button onClick={() => postToParent({ type: 'CLOSE_PLUGIN' })} aria-label="Close"
            className="rounded-lg p-2 hover:bg-white/10"><X className="size-4" /></button>
        </>
      )}
    </header>
  );
}
