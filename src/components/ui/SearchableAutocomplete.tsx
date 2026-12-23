"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Plus, Search, X } from "lucide-react";

export interface AutocompleteOption {
  id: string;
  label: string;
  subLabel?: string;
  badge?: string;
  searchKeywords?: string;
}

interface SearchableAutocompleteProps {
  options: AutocompleteOption[];
  value: string;
  onChange: (id: string) => void;
  placeholder?: string;
  emptyText?: string;
  className?: string;
  onCreateNew?: (typedText: string) => void;
  createNewLabel?: string;
}

export default function SearchableAutocomplete({
  options,
  value,
  onChange,
  placeholder = "Gõ tên để tìm kiếm gợi ý...",
  emptyText = "Không tìm thấy kết quả phù hợp",
  className = "",
  onCreateNew,
  createNewLabel = "Thêm mới",
}: SearchableAutocompleteProps) {
  const selected = options.find((o) => o.id === value);
  const [query, setQuery] = useState(selected?.label ?? "");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(selected?.label ?? "");
  }, [selected?.label, value]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setQuery(selected?.label ?? "");
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [selected?.label]);

  const rankedOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || (selected && q === selected.label.toLowerCase())) {
      return options.slice(0, 12);
    }
    return options
      .map((opt) => {
        const hay = `${opt.label} ${opt.subLabel ?? ""} ${
          opt.searchKeywords ?? ""
        }`.toLowerCase();
        const labelLower = opt.label.toLowerCase();
        let score = 0;
        if (labelLower === q) score = 100;
        else if (labelLower.startsWith(q)) score = 80;
        else if (labelLower.includes(q)) score = 60;
        else if (hay.includes(q)) score = 40;
        return { opt, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((x) => x.opt);
  }, [options, query, selected]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            if (!e.target.value.trim()) onChange("");
          }}
          placeholder={placeholder}
          className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
        {(query || value) && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              onChange("");
              setOpen(true);
            }}
            className="absolute right-2.5 top-2.5 rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          {rankedOptions.length === 0 ? (
            <div className="space-y-2 px-2 py-2 text-center">
              <p className="text-xs text-slate-400">{emptyText}</p>
              {onCreateNew && query.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    const txt = query.trim();
                    setOpen(false);
                    onCreateNew(txt);
                  }}
                  className="btn-press inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {createNewLabel} &quot;{query.trim()}&quot;
                </button>
              )}
            </div>
          ) : (
            <>
              {rankedOptions.map((opt) => {
                const isSelected = opt.id === value;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onChange(opt.id);
                      setQuery(opt.label);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                      isSelected
                        ? "bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300"
                        : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{opt.label}</p>
                      {opt.subLabel && (
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {opt.subLabel}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {opt.badge && (
                        <span className="whitespace-nowrap rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {opt.badge}
                        </span>
                      )}
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 text-blue-600" />
                      )}
                    </div>
                  </button>
                );
              })}
              {onCreateNew &&
                query.trim() &&
                !rankedOptions.some(
                  (o) => o.label.toLowerCase() === query.trim().toLowerCase()
                ) && (
                  <button
                    type="button"
                    onClick={() => {
                      const txt = query.trim();
                      setOpen(false);
                      onCreateNew(txt);
                    }}
                    className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-blue-300 bg-blue-50/60 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {createNewLabel} &quot;{query.trim()}&quot;
                  </button>
                )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
