import { useEffect, useRef } from 'react';

interface ShortcutConfig {
  key: string;
  ctrl?: boolean;
  cmd?: boolean;
  shift?: boolean;
  alt?: boolean;
  action: () => void;
  preventDefault?: boolean;
}

export const useKeyboardShortcuts = (shortcuts: ShortcutConfig[]) => {
  const sequenceRef = useRef<string[]>([]);
  const sequenceTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't capture keys when typing in inputs
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.contentEditable === 'true'
      ) {
        return;
      }

      // Check for exact matches first
      for (const shortcut of shortcuts) {
        const ctrlOrCmd =
          shortcut.cmd === true ? (e.metaKey || e.ctrlKey) :
          shortcut.ctrl === true ? e.ctrlKey :
          (shortcut.cmd === false || shortcut.ctrl === false) ? (!e.metaKey && !e.ctrlKey) :
          true;
        const shift = shortcut.shift === true ? e.shiftKey : shortcut.shift === false ? !e.shiftKey : true;
        const alt = shortcut.alt === true ? e.altKey : shortcut.alt === false ? !e.altKey : true;

        if (
          e.key.toLowerCase() === shortcut.key.toLowerCase() &&
          ctrlOrCmd &&
          shift &&
          alt &&
          !shortcut.key.includes(' ')
        ) {
          if (shortcut.preventDefault !== false) {
            e.preventDefault();
          }
          shortcut.action();
          return;
        }
      }

      // Handle sequence shortcuts (like 'g b' for go to board)
      const key = e.key.toLowerCase();

      // Reset sequence on modifier keys
      if (e.metaKey || e.ctrlKey || e.altKey) {
        sequenceRef.current = [];
        return;
      }

      sequenceRef.current.push(key);

      // Clear sequence after 1 second
      if (sequenceTimeoutRef.current) {
        clearTimeout(sequenceTimeoutRef.current);
      }
      sequenceTimeoutRef.current = setTimeout(() => {
        sequenceRef.current = [];
      }, 1000);

      // Check for sequence matches
      const sequence = sequenceRef.current.join(' ');
      for (const shortcut of shortcuts) {
        if (shortcut.key.includes(' ') && sequence === shortcut.key.toLowerCase()) {
          if (shortcut.preventDefault !== false) {
            e.preventDefault();
          }
          shortcut.action();
          sequenceRef.current = [];
          return;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (sequenceTimeoutRef.current) {
        clearTimeout(sequenceTimeoutRef.current);
      }
    };
  }, [shortcuts]);
};