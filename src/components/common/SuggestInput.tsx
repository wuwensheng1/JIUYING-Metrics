import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { aiApi } from '@/services/aiApi';
import { supersonicApi } from '@/services/supersonicApi';

interface SuggestInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  agentId?: number;
  className?: string;
}

interface SuggestItem {
  text: string;
  source: string;
}

export const SuggestInput: React.FC<SuggestInputProps> = ({
  value,
  onChange,
  onSubmit,
  placeholder = '输入你的业务问题...',
  agentId,
  className = '',
}) => {
  const [suggestions, setSuggestions] = useState<SuggestItem[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchSuggestions = useCallback(async (query: string) => {
    if (!query || query.length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    setLoading(true);
    try {
      const items: SuggestItem[] = [];

      try {
        const mapped = await supersonicApi.mapTerm(query);
        if (mapped.mapped && mapped.mapped !== query) {
          items.push({ text: `${query} → ${mapped.mapped}`, source: 'schema' });
        }
      } catch (e: unknown) {
        console.warn('SuggestInput: 术语映射请求失败', e);
      }

      try {
        const suggestResp = await aiApi.suggest(query);
        if (suggestResp.suggestions && suggestResp.suggestions.length > 0) {
          suggestResp.suggestions.forEach((s) => {
            items.push({ text: s, source: 'recommend' });
          });
        }
        if (suggestResp.parseOptions && suggestResp.parseOptions.length > 0) {
          suggestResp.parseOptions.forEach((parse) => {
            if (parse.name) {
              items.push({ text: `${query} → ${parse.name}`, source: 'dataset' });
            }
          });
        }
      } catch (e: unknown) {
        console.warn('SuggestInput: AI推荐请求失败', e);
      }

      const builtinSuggestions: Record<string, string[]> = {
        '日活': ['日活的环比变化', '日活的趋势', '按业务域对比日活'],
        '产量': ['产量的环比变化', '产量的趋势', '按业务域对比产量'],
        '销售': ['销售收入的环比变化', '销售收入的趋势', '按业务域对比销售收入'],
        '能耗': ['能耗的环比变化', '能耗的趋势', '按业务域对比能耗'],
        '合格': ['合格率的环比变化', '合格率的趋势', '按业务域对比合格率'],
        '环比': ['生产产量的环比变化', '销售收入的环比变化', '合格率的环比变化'],
        '同比': ['生产产量的同比变化', '销售收入的同比变化'],
        '趋势': ['生产产量的趋势', '销售收入的趋势'],
        '对比': ['按业务域对比生产产量', '按业务域对比销售收入'],
        'Top': ['产量Top5', '销售收入Top3'],
      };

      for (const [keyword, sugs] of Object.entries(builtinSuggestions)) {
        if (query.includes(keyword)) {
          sugs.forEach((s) => {
            if (!items.find(i => i.text === s)) {
              items.push({ text: s, source: 'builtin' });
            }
          });
        }
      }

      setSuggestions(items.slice(0, 8));
      setShowDropdown(items.length > 0);
    } catch {
      setSuggestions([]);
      setShowDropdown(false);
    } finally {
      setLoading(false);
    }
  }, [agentId]);

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      fetchSuggestions(value);
    }, 400);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [value, fetchSuggestions]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, -1));
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault();
      const item = suggestions[selectedIndex];
      const text = item.text.includes(' → ') ? item.text.split(' → ')[0] + item.text.split(' → ')[1] : item.text;
      onChange(text);
      setShowDropdown(false);
      onSubmit?.();
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
    }
  };

  const handleSelect = (item: SuggestItem) => {
    const text = item.text.includes(' → ') ? item.text.split(' → ').pop()! : item.text;
    onChange(text);
    setShowDropdown(false);
    onSubmit?.();
  };

  const getSourceBadge = (source: string) => {
    switch (source) {
      case 'schema':
        return <span className="text-xs px-1.5 py-0.5 bg-purple-50 text-purple-600 rounded">映射</span>;
      case 'dataset':
        return <span className="text-xs px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded">数据集</span>;
      case 'recommend':
        return <span className="text-xs px-1.5 py-0.5 bg-amber-50 text-amber-600 rounded">推荐</span>;
      case 'builtin':
        return <span className="text-xs px-1.5 py-0.5 bg-emerald-50 text-emerald-600 rounded">常用</span>;
      case 'matched':
        return <span className="text-xs px-1.5 py-0.5 bg-emerald-50 text-emerald-600 rounded">匹配</span>;
      default:
        return null;
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setSelectedIndex(-1);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && selectedIndex < 0) {
              onSubmit?.();
            } else {
              handleKeyDown(e);
            }
          }}
          onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
          placeholder={placeholder}
          className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
        />
        {loading && (
          <Loader2 size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 animate-spin" />
        )}
      </div>

      {showDropdown && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
          {suggestions.map((item, idx) => (
            <div
              key={idx}
              className={`flex items-center justify-between px-4 py-2.5 cursor-pointer transition-colors ${
                idx === selectedIndex ? 'bg-emerald-50' : 'hover:bg-gray-50'
              }`}
              onClick={() => handleSelect(item)}
              onMouseEnter={() => setSelectedIndex(idx)}
            >
              <span className="text-sm text-gray-700 truncate flex-1">{item.text}</span>
              {getSourceBadge(item.source)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
