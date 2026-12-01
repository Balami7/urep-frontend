'use client';

import React, { ChangeEvent, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, ChevronDown, Search } from 'lucide-react';

interface TextFieldProps {
  type: 'text' | 'email' | 'password' | 'dropdown' | 'date' | 'number';
  label?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  options?: { value: string; label: string }[];
  required?: boolean;
  className?: string;
  error?: string;
  id?: string;
  name?: string;
  disabled?: boolean;
  readOnly?: boolean;
  hint?: string;
}

const baseInput =
  'w-full px-3 py-2.5 text-sm border rounded-lg bg-white transition-colors ' +
  'focus:outline-none focus:ring-1 focus:ring-[#277B12] focus:border-[#277B12] ' +
  'placeholder:text-gray-400';

const errorBorder = 'border-red-400';
const normalBorder = 'border-gray-300';
const disabledCls = 'bg-gray-50 text-gray-500 cursor-not-allowed';

const TextField: React.FC<TextFieldProps> = ({
  type,
  label,
  placeholder,
  value,
  onChange,
  options = [],
  required = false,
  className = '',
  error,
  id,
  name,
  disabled = false,
  readOnly = false,
  hint,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [dropdownSearch, setDropdownSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isDropdownOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
        setDropdownSearch('');
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isDropdownOpen]);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    onChange(e.target.value);
  };

  const borderCls = error ? errorBorder : normalBorder;
  const stateCls = disabled || readOnly ? disabledCls : '';

  const renderInput = () => {
    switch (type) {
      case 'dropdown':
        const selectedOption = options.find((option) => option.value === value);
        const filteredOptions = options.filter((option) =>
          option.label.toLowerCase().includes(dropdownSearch.toLowerCase())
        );
        return (
          <div ref={dropdownRef} className="relative">
            <input type="hidden" name={name} value={value} required={required} />
            <button
              type="button"
              id={id}
              disabled={disabled || readOnly}
              onClick={() => {
                setIsDropdownOpen((current) => !current);
                setDropdownSearch('');
              }}
              className={`${baseInput} ${borderCls} ${stateCls} flex items-center justify-between truncate pr-9 text-left ${className}`}
              aria-haspopup="listbox"
              aria-expanded={isDropdownOpen}
            >
              <span className={selectedOption ? 'text-gray-900' : 'text-gray-400'}>
                {selectedOption?.label || placeholder || 'Select an option'}
              </span>
              <ChevronDown
                size={16}
                className={`absolute right-3 text-gray-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {isDropdownOpen && (
              <div className="absolute z-50 mt-1.5 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
                <div className="border-b border-gray-100 p-2">
                  <div className="relative">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={dropdownSearch}
                      onChange={(event) => setDropdownSearch(event.target.value)}
                      placeholder="Search options..."
                      autoFocus
                      className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-3 text-sm text-gray-900 outline-none focus:border-[#277B12] focus:ring-1 focus:ring-[#277B12]"
                    />
                  </div>
                </div>
                <div role="listbox" className="max-h-52 overflow-y-auto p-1.5">
                  {filteredOptions.map((option) => (
                    <button
                      type="button"
                      role="option"
                      aria-selected={value === option.value}
                      key={option.value}
                      onClick={() => {
                        onChange(option.value);
                        setIsDropdownOpen(false);
                        setDropdownSearch('');
                      }}
                      className={`w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                        value === option.value
                          ? 'bg-emerald-50 font-semibold text-[#277B12]'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                  {filteredOptions.length === 0 && (
                    <p className="px-3 py-3 text-center text-sm text-gray-400">No options found</p>
                  )}
                </div>
              </div>
            )}
          </div>
        );

      case 'password':
        return (
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              id={id}
              name={name}
              value={value}
              onChange={handleChange}
              placeholder={placeholder}
              className={`${baseInput} ${borderCls} ${stateCls} pr-10 ${className}`}
              required={required}
              disabled={disabled}
              readOnly={readOnly}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        );

      case 'date':
        return (
          <input
            type="date"
            id={id}
            name={name}
            value={value}
            onChange={handleChange}
            className={`${baseInput} ${borderCls} ${stateCls} ${className}`}
            required={required}
            disabled={disabled}
            readOnly={readOnly}
          />
        );

      case 'number':
        return (
          <input
            type="number"
            id={id}
            name={name}
            value={value}
            onChange={handleChange}
            placeholder={placeholder}
            className={`${baseInput} ${borderCls} ${stateCls} ${className}`}
            required={required}
            disabled={disabled}
            readOnly={readOnly}
          />
        );

      case 'email':
        return (
          <input
            type="email"
            id={id}
            name={name}
            value={value}
            onChange={handleChange}
            placeholder={placeholder}
            className={`${baseInput} ${borderCls} ${stateCls} ${className}`}
            required={required}
            disabled={disabled}
            readOnly={readOnly}
          />
        );

      case 'text':
      default:
        return (
          <input
            type="text"
            id={id}
            name={name}
            value={value}
            onChange={handleChange}
            placeholder={placeholder}
            className={`${baseInput} ${borderCls} ${stateCls} ${className}`}
            required={required}
            disabled={disabled}
            readOnly={readOnly}
          />
        );
    }
  };

  return (
    <div className="flex flex-col gap-1 mb-2.5">
      {label && (
        <label htmlFor={id} className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      {renderInput()}
      {hint && !error && <p className="text-xs text-gray-400">{hint}</p>}
      {error && (
        <p className="text-xs text-red-500 flex items-center gap-1">
          <span className="inline-block w-1 h-3 bg-red-500 rounded-full" />
          {error}
        </p>
      )}
    </div>
  );
};

export default TextField;
