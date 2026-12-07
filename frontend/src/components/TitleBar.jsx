import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Minus, Square, X } from 'lucide-react';
import Logo from './Logo';

function RestoreIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      aria-hidden="true"
    >
      <rect x="1.75" y="3.75" width="6.5" height="6.5" rx="0.75" />
      <path d="M3.75 3.75V2.5a.75.75 0 0 1 .75-.75h5a.75.75 0 0 1 .75.75v5a.75.75 0 0 1-.75.75H8.25" />
    </svg>
  );
}

export default function TitleBar({ showMenus = false, menus = [] }) {
  const [windowState, setWindowState] = useState({
    minimizable: true,
    maximizable: showMenus,
    maximized: false,
  });
  const [openMenuId, setOpenMenuId] = useState(null);

  const menuContainerRef = useRef(null);
  const triggerRefs = useRef({});
  const dropdownRef = useRef(null);

  useEffect(() => {
    const api = window.keychain;
    if (!api) {
      setWindowState({
        minimizable: true,
        maximizable: showMenus,
        maximized: false,
      });
      return undefined;
    }

    let active = true;

    api
      .invoke('window:state', null)
      .then((result) => {
        if (active && result?.ok && result.data) {
          setWindowState(result.data);
        }
      })
      .catch(() => {});

    const unsubscribe = api.onWindowState?.((nextState) => {
      if (active && nextState) {
        setWindowState(nextState);
      }
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [showMenus]);

  const closeMenu = useCallback(({ restoreFocus = false } = {}) => {
    setOpenMenuId((current) => {
      if (restoreFocus && current && triggerRefs.current[current]) {
        requestAnimationFrame(() => triggerRefs.current[current]?.focus());
      }
      return null;
    });
  }, []);

  useEffect(() => {
    if (!openMenuId) return undefined;

    function handlePointerDown(event) {
      if (!menuContainerRef.current?.contains(event.target)) {
        setOpenMenuId(null);
      }
    }

    function handleWindowBlur() {
      setOpenMenuId(null);
    }

    function handleGlobalKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu({ restoreFocus: true });
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('keydown', handleGlobalKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [openMenuId, closeMenu]);

  function focusAdjacentMenu(currentId, direction, openNext) {
    if (!menus.length) return;
    const index = menus.findIndex((menu) => menu.id === currentId);
    if (index === -1) return;
    const nextIndex = (index + direction + menus.length) % menus.length;
    const nextMenu = menus[nextIndex];
    triggerRefs.current[nextMenu.id]?.focus();
    if (openNext) {
      setOpenMenuId(nextMenu.id);
    }
  }

  function focusMenuItem(position) {
    requestAnimationFrame(() => {
      const items = Array.from(
        dropdownRef.current?.querySelectorAll('[role="menuitem"]:not(:disabled)') || [],
      );
      if (!items.length) return;
      if (position === 'last') {
        items[items.length - 1].focus();
      } else {
        items[0].focus();
      }
    });
  }

  function handleTriggerKeyDown(event, menuId) {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusAdjacentMenu(menuId, 1, Boolean(openMenuId));
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusAdjacentMenu(menuId, -1, Boolean(openMenuId));
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpenMenuId(menuId);
      focusMenuItem('first');
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setOpenMenuId(menuId);
      focusMenuItem('last');
    }
  }

  function handleDropdownKeyDown(event, menuId) {
    const items = Array.from(
      dropdownRef.current?.querySelectorAll('[role="menuitem"]:not(:disabled)') || [],
    );
    const currentIndex = items.indexOf(document.activeElement);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (items.length) {
        const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % items.length;
        items[nextIndex].focus();
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (items.length) {
        const prevIndex = currentIndex <= 0 ? items.length - 1 : currentIndex - 1;
        items[prevIndex].focus();
      }
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusAdjacentMenu(menuId, 1, true);
      focusMenuItem('first');
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusAdjacentMenu(menuId, -1, true);
      focusMenuItem('first');
    }
  }

  async function handleMinimize() {
    setOpenMenuId(null);
    await window.keychain?.invoke('window:minimize', null);
  }

  async function handleToggleMaximize() {
    setOpenMenuId(null);
    const result = await window.keychain?.invoke('window:toggle-maximize', null);
    if (result?.ok && result.data) {
      setWindowState(result.data);
    }
  }

  async function handleClose() {
    setOpenMenuId(null);
    await window.keychain?.invoke('window:close', null);
  }

  return (
    <div className="kc-drag relative z-50 flex h-[38px] shrink-0 items-center border-b border-[var(--border)] bg-[var(--panel)] pl-3 select-none">
      <div className="flex shrink-0 items-center">
        <Logo
          size={18}
          className="gap-2"
          nameClassName="text-[11px] font-bold tracking-[0.16em] text-[var(--text)]"
        />
      </div>

      {showMenus && menus.length > 0 && (
        <>
          <div className="mx-2.5 h-4 w-px shrink-0 bg-[var(--border)]" aria-hidden="true" />
          <nav
            ref={menuContainerRef}
            aria-label="Application menu"
            role="menubar"
            className="kc-no-drag flex items-center gap-0.5"
          >
            {menus.map((menu) => {
              const isOpen = openMenuId === menu.id;
              return (
                <div key={menu.id} className="relative">
                  <button
                    ref={(node) => {
                      triggerRefs.current[menu.id] = node;
                    }}
                    type="button"
                    role="menuitem"
                    aria-haspopup="menu"
                    aria-expanded={isOpen}
                    onClick={() => setOpenMenuId((current) => (current === menu.id ? null : menu.id))}
                    onMouseEnter={() => {
                      if (openMenuId && openMenuId !== menu.id) {
                        setOpenMenuId(menu.id);
                      }
                    }}
                    onKeyDown={(event) => handleTriggerKeyDown(event, menu.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] ${
                      isOpen
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'text-[var(--muted)] hover:bg-[var(--field-hover)] hover:text-[var(--text)]'
                    }`}
                  >
                    {menu.label}
                  </button>

                  {isOpen && (
                    <div
                      ref={dropdownRef}
                      role="menu"
                      aria-label={menu.label}
                      onKeyDown={(event) => handleDropdownKeyDown(event, menu.id)}
                      className="kc-no-drag absolute left-0 top-full z-50 mt-1 min-w-[230px] rounded-xl border border-[var(--border)] bg-[var(--panel)] p-1.5 shadow-[var(--shadow)]"
                    >
                      {menu.items.map((item, index) => {
                        if (item.type === 'separator') {
                          return (
                            <div
                              key={`${menu.id}-sep-${index}`}
                              role="separator"
                              className="my-1 h-px bg-[var(--border)]"
                            />
                          );
                        }

                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="menuitem"
                            disabled={item.disabled}
                            onClick={() => {
                              setOpenMenuId(null);
                              item.onSelect?.();
                            }}
                            className={`flex w-full items-center justify-between gap-4 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-45 ${
                              item.danger
                                ? 'text-[var(--danger)] hover:bg-[var(--danger-soft)]'
                                : 'text-[var(--text)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center text-[var(--accent)]">
                                {item.checked ? <Check size={13} /> : null}
                              </span>
                              <span>{item.label}</span>
                            </span>
                            {item.shortcut && (
                              <span className="text-[11px] text-[var(--faint)]">{item.shortcut}</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </>
      )}

      <div className="h-full min-w-4 flex-1" aria-hidden="true" />

      <div className="kc-no-drag flex h-full shrink-0 items-stretch">
        {windowState.minimizable && (
          <button
            type="button"
            onClick={handleMinimize}
            title="Minimize"
            aria-label="Minimize window"
            className="inline-flex h-full w-11 items-center justify-center text-[var(--muted)] transition-colors hover:bg-[var(--field-hover)] hover:text-[var(--text)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <Minus size={14} />
          </button>
        )}

        {windowState.maximizable && (
          <button
            type="button"
            onClick={handleToggleMaximize}
            title={windowState.maximized ? 'Restore' : 'Maximize'}
            aria-label={windowState.maximized ? 'Restore window' : 'Maximize window'}
            className="inline-flex h-full w-11 items-center justify-center text-[var(--muted)] transition-colors hover:bg-[var(--field-hover)] hover:text-[var(--text)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            {windowState.maximized ? <RestoreIcon /> : <Square size={11} />}
          </button>
        )}

        <button
          type="button"
          onClick={handleClose}
          title="Close"
          aria-label="Close window"
          className="inline-flex h-full w-11 items-center justify-center text-[var(--muted)] transition-colors hover:bg-[var(--danger)] hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
