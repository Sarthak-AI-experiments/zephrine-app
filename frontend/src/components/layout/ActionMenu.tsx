'use client';

import Image from 'next/image';
import { createPortal } from 'react-dom';
import { useState, useRef, useEffect } from 'react';

interface ActionMenuProps {
  onEdit?: () => void;
  onDuplicate?: () => void;
  onExport?: () => void;
  onDelete?: () => void;
  onDownloadCsv?: () => void;
}
const MENU_WIDTH = 224;
const ActionMenu = ({
  onEdit,
  onDuplicate,
  onExport,
  onDelete,
  onDownloadCsv,
}: ActionMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const openMenu = () => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    setMenuPosition({
      top: rect.bottom,                
      left: rect.right - MENU_WIDTH,   
    });
    setIsOpen(true);
  };
  const closeMenu = () => setIsOpen(false);
  const toggleMenu = () => {
    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  };
  useEffect(() => {
    if (!isOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (
        menuRef.current &&
        buttonRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        closeMenu();
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu();
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onScroll = () => closeMenu();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, [isOpen]);
  const handleItem = (cb?: () => void) => {
    cb?.();
    closeMenu();
  };
  return (
    <div className="relative">
      <button
        ref={buttonRef}
        className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-gray-100 transition-colors"
        onClick={toggleMenu}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <Image src="/images/new_users/Menu Dots.svg" alt="Actions" width={24} height={24} />
      </button>
      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            className="fixed z-50 bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5"
            style={{
              top: `${menuPosition.top}px`,
              left: `${menuPosition.left}px`,
              width: `${MENU_WIDTH}px`,
            }}
            role="menu"
            aria-orientation="vertical"
            tabIndex={-1}
          >
            <div className="px-1 py-1">
              {onEdit && (
                <button
                  className="text-gray-900 hover:bg-[#F6F3FB] hover:text-[#4F378A] group flex w-full items-center rounded-md px-2 py-2 text-sm"
                  role="menuitem"
                  onClick={() => handleItem(onEdit)}
                >
                  Rename
                </button>
              )}
              {onDuplicate && (
                <button
                  className="text-gray-900 hover:bg-[#F6F3FB] hover:text-[#4F378A] group flex w-full items-center rounded-md px-2 py-2 text-sm"
                  role="menuitem"
                  onClick={() => handleItem(onDuplicate)}
                >
                  Duplicate
                </button>
              )}
              {onExport && (
                <button
                  className="text-gray-900 hover:bg-[#F6F3FB] hover:text-[#4F378A] group flex w-full items-center rounded-md px-2 py-2 text-sm"
                  role="menuitem"
                  onClick={() => handleItem(onExport)}
                >
                  Export Parameters
                </button>
              )}
              {onDownloadCsv && (
                <button
                  className="text-gray-900 hover:bg-[#F6F3FB] hover:text-[#4F378A] group flex w-full items-center rounded-md px-2 py-2 text-sm"
                  role="menuitem"
                  onClick={() => handleItem(onDownloadCsv)}
                >
                  Export Raw Data
                </button>
              )}
              {onDelete && (
                <button
                  className="text-danger hover:bg-[#F6F3FB] group flex w-full items-center rounded-md px-2 py-2 text-sm"
                  role="menuitem"
                  onClick={() => handleItem(onDelete)}
                >
                  Delete
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
export default ActionMenu;