import { useState, useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import Dropdown from './Dropdown';

const SearchBar = ({
  placeholder = 'Search...',
  value,
  onChange,
  debounceMs = 300,
  filters,
  onFilterChange,
  className = '',
}) => {
  const [localValue, setLocalValue] = useState(value || '');
  const debounceRef = useRef(null);

  useEffect(() => {
    setLocalValue(value || '');
  }, [value]);

  const handleChange = (e) => {
    const newValue = e.target.value;
    setLocalValue(newValue);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onChange?.(newValue);
    }, debounceMs);
  };

  const handleClear = () => {
    setLocalValue('');
    onChange?.('');
  };

  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <div className="relative flex-1 min-w-[200px]">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="text"
          value={localValue}
          onChange={handleChange}
          placeholder={placeholder}
          className="w-full pl-10 pr-9 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-400 transition-shadow"
          id="search-input"
        />
        {localValue && (
          <button
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {filters?.map((filter) => (
        <Dropdown
          key={filter.key}
          value={filter.value || ''}
          onChange={(e) => onFilterChange?.(filter.key, e.target.value)}
          placeholder={filter.label}
          options={filter.options || []}
          showClearOption={true}
          clearOptionLabel={filter.label}
          className="w-48"
          id={`filter-${filter.key}`}
        />
      ))}
    </div>
  );
};

export default SearchBar;
