import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';

export interface SelectOption {
  value: string;
  label: string;
}

interface CustomSelectProps {
  options: SelectOption[];
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  searchable?: boolean;
  /** aria-label for accessibility */
  'aria-label'?: string;
}

/**
 * 自定义下拉选择组件
 * - 不使用原生 select，避免系统样式
 * - 支持搜索过滤
 * - 移动端底部弹出 sheet
 * - 桌面端使用 Portal 挂载到 body，避免被 Modal overflow 裁剪
 */
export const CustomSelect: React.FC<CustomSelectProps> = ({
  options,
  value,
  onChange,
  placeholder = '请选择',
  disabled = false,
  className = '',
  searchable = false,
  'aria-label': ariaLabel,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});

  // 检测是否移动端
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // 计算桌面端下拉面板位置
  const updateDropdownPosition = useCallback(() => {
    if (!containerRef.current || isMobile) return;
    const rect = containerRef.current.getBoundingClientRect();
    setDropdownStyle({
      position: 'fixed',
      top: rect.bottom + 4,
      left: rect.left,
      width: rect.width,
    });
  }, [isMobile]);

  // 打开时计算位置
  useEffect(() => {
    if (isOpen && !isMobile) {
      updateDropdownPosition();
    }
  }, [isOpen, isMobile, updateDropdownPosition]);

  // 滚动/resize 时更新位置
  useEffect(() => {
    if (!isOpen || isMobile) return;
    const handleUpdate = () => updateDropdownPosition();
    window.addEventListener('scroll', handleUpdate, true);
    window.addEventListener('resize', handleUpdate);
    return () => {
      window.removeEventListener('scroll', handleUpdate, true);
      window.removeEventListener('resize', handleUpdate);
    };
  }, [isOpen, isMobile, updateDropdownPosition]);

  // 点击外部关闭（仅桌面端）
  useEffect(() => {
    if (!isOpen || isMobile) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        const portalDropdown = document.getElementById('custom-select-portal');
        if (portalDropdown && portalDropdown.contains(e.target as Node)) return;
        setIsOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, isMobile]);

  // 打开时聚焦搜索框
  useEffect(() => {
    if (isOpen && searchable && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  }, [isOpen, searchable]);

  // ESC 关闭
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const toggle = useCallback(() => {
    if (disabled) return;
    setIsOpen((prev) => !prev);
    if (isOpen) setSearch('');
  }, [disabled, isOpen]);

  const handleSelect = useCallback((optionValue: string) => {
    onChange?.(optionValue);
    setIsOpen(false);
    setSearch('');
  }, [onChange]);

  const closeSheet = useCallback(() => {
    setIsOpen(false);
    setSearch('');
  }, []);

  const selectedOption = options.find((o) => o.value === value);

  const filteredOptions = search
    ? options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase()))
    : options;

  // 阻止移动端 body 滚动
  useEffect(() => {
    if (isOpen && isMobile) {
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = ''; };
    }
  }, [isOpen, isMobile]);

  const renderDropdown = () => {
    if (!isOpen) return null;

    const content = (
      <>
        {searchable && (
          <div className="p-2 border-b border-surface-variant">
            <input
              ref={searchInputRef}
              type="text"
              className="w-full px-3 py-2 bg-surface border border-outline-variant rounded text-sm text-on-surface focus:outline-none focus:border-primary"
              placeholder="搜索..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}
        <div className="max-h-[240px] overflow-y-auto overscroll-contain">
          {filteredOptions.length === 0 ? (
            <div className="px-3 py-4 text-center text-sm text-on-surface-variant">
              无匹配选项
            </div>
          ) : (
            filteredOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`w-full text-left px-4 py-3 text-sm transition-colors truncate ${
                  option.value === value
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-on-surface hover:bg-surface-container-low active:bg-surface-container-low'
                }`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelect(option.value);
                }}
              >
                {option.label}
              </button>
            ))
          )}
        </div>
      </>
    );

    // 移动端：底部弹出 sheet
    if (isMobile) {
      return createPortal(
        <div
          className="fixed inset-0 z-[9999] flex flex-col justify-end"
          onPointerDown={(e) => {
            // 只有点击 backdrop 区域才关闭（即点击目标是当前容器本身）
            if (e.target === e.currentTarget) {
              closeSheet();
            }
          }}
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40"
            onPointerDown={(e) => {
              e.stopPropagation();
              closeSheet();
            }}
          />
          {/* Sheet */}
          <div
            className="relative bg-surface-bright rounded-t-2xl max-h-[60vh] flex flex-col animate-slide-up"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-surface-variant">
              <span className="text-sm font-medium text-on-surface">
                {ariaLabel || placeholder}
              </span>
              <button
                type="button"
                className="text-on-surface-variant p-2 -mr-1"
                onClick={closeSheet}
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M5 5L15 15M15 5L5 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            {content}
          </div>
        </div>,
        document.body
      );
    }

    // 桌面端：Portal 挂载到 body，避免被 Modal overflow 裁剪
    return createPortal(
      <div
        id="custom-select-portal"
        className="bg-surface-bright border border-outline-variant rounded-lg shadow-lg z-[200] overflow-hidden"
        style={dropdownStyle}
      >
        {content}
      </div>,
      document.body
    );
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        className={`w-full h-[44px] bg-surface-bright border border-outline-variant rounded-lg px-3 pr-8 font-body-md text-body-md text-left transition-colors truncate ${
          disabled
            ? 'opacity-50 cursor-not-allowed'
            : 'cursor-pointer hover:border-primary/50'
        } ${isOpen ? 'border-primary ring-1 ring-primary' : ''} ${
          selectedOption ? 'text-on-surface' : 'text-outline'
        }`}
        onClick={toggle}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        {selectedOption ? selectedOption.label : placeholder}
      </button>
      {/* Chevron icon */}
      <span className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-transform ${isOpen ? 'rotate-180' : ''}`}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-on-surface-variant">
          <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {renderDropdown()}
    </div>
  );
};

export default CustomSelect;
