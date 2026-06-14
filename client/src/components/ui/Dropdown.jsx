import React, { useState, useEffect, useRef, forwardRef } from 'react';
import { ChevronDown, Search, Check } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

const Dropdown = forwardRef(({
  options = [],
  value,
  defaultValue,
  onChange,
  onBlur,
  name,
  placeholder = 'Select...',
  error,
  className = '',
  disabled = false,
  searchable = false,
  showClearOption = false,
  clearOptionLabel = 'None',
  id,
}, ref) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedValue, setSelectedValue] = useState(value ?? defaultValue ?? '');
  const containerRef = useRef(null);

  // Sync with controlled value changes
  useEffect(() => {
    if (value !== undefined) {
      setSelectedValue(value);
    }
  }, [value]);

  // Handle click outside to close
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        onBlur?.();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onBlur]);

  const handleOptionClick = (optionValue) => {
    setSelectedValue(optionValue);
    setIsOpen(false);
    setSearchTerm('');
    if (onChange) {
      onChange({
        target: {
          name,
          value: optionValue,
        },
      });
    }
  };

  const allOptions = showClearOption
    ? [{ value: '', label: clearOptionLabel }, ...options]
    : options;

  const selectedOption = allOptions.find((opt) => String(opt.value) === String(selectedValue));
  const displayLabel = selectedOption ? selectedOption.label : placeholder;

  const filteredOptions = searchable
    ? allOptions.filter((opt) =>
        String(opt.label).toLowerCase().includes(searchTerm.toLowerCase())
      )
    : allOptions;

  return (
    <div ref={containerRef} className={`relative w-full ${className}`} id={id}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`flex items-center justify-between w-full px-3.5 py-2.5 bg-white border rounded-xl text-sm transition-all focus:outline-none focus:ring-2 cursor-pointer ${
          disabled
            ? 'bg-slate-50 text-slate-400 cursor-not-allowed border-slate-200'
            : error
            ? 'border-red-500 focus:ring-red-500/20 focus:border-red-500 text-slate-800'
            : 'border-slate-200 focus:ring-sky-500/20 focus:border-sky-400 hover:border-slate-300 text-slate-700'
        }`}
      >
        <span className={`truncate ${!selectedOption || selectedValue === '' ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
          {displayLabel}
        </span>
        <ChevronDown
          size={18}
          className={`text-slate-400 transition-transform duration-200 shrink-0 ml-2 ${
            isOpen ? 'rotate-180 text-sky-500' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.12, ease: 'easeOut' }}
            className="absolute z-50 w-full mt-1.5 bg-white border border-slate-100 rounded-xl shadow-xl overflow-hidden flex flex-col min-w-[150px]"
          >
            {searchable && (
              <div className="relative border-b border-slate-100 p-2 bg-slate-50/50 shrink-0">
                <Search
                  size={14}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-sky-400 transition-colors"
                />
              </div>
            )}

            <div className="overflow-y-auto py-1 max-h-48 scrollbar-thin">
              {filteredOptions.length > 0 ? (
                filteredOptions.map((option, idx) => {
                  const isSelected = String(option.value) === String(selectedValue);
                  return (
                    <button
                      key={`${option.value}-${idx}`}
                      type="button"
                      onClick={() => handleOptionClick(option.value)}
                      className={`flex items-center justify-between w-full px-3.5 py-2 text-sm text-left transition-colors cursor-pointer hover:bg-slate-50 ${
                        isSelected
                          ? 'bg-sky-50/60 text-sky-700 font-semibold'
                          : option.value === ''
                          ? 'text-slate-400 italic'
                          : 'text-slate-600'
                      }`}
                    >
                      <span className="truncate">{option.label}</span>
                      {isSelected && <Check size={16} className="text-sky-500 shrink-0 ml-2" />}
                    </button>
                  );
                })
              ) : (
                <div className="px-3 py-3 text-xs text-slate-400 text-center">
                  No options found
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <input
        type="hidden"
        name={name}
        value={selectedValue}
        ref={ref}
      />
    </div>
  );
});

Dropdown.displayName = 'Dropdown';

export default Dropdown;
