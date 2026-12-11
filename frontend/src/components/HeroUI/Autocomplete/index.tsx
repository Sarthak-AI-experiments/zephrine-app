import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import { Autocomplete as HeroAutocomplete, AutocompleteItem } from "@heroui/react";

export interface SearchItem {
  label: string;
  key: string;
  description?: string;
}

interface AutocompleteProps {
  items: SearchItem[];
  placeholder?: string;
  className?: string;
  variant?: 'flat' | 'bordered' | 'underlined';
  label?: string;
  onSelectionChange?: (selectedItems: SearchItem[]) => void;
  selectedItems?: SearchItem[];
  color?: 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger';
  isLoading?: boolean;
  isVirtualized?: boolean;
}

export function Autocomplete({
  items,
  placeholder = 'Search...',
  className = 'max-w-xs',
  variant = 'flat',
  onSelectionChange,
  selectedItems: externalSelectedItems,
  color = 'default',
  isLoading = false,
  isVirtualized,
}: AutocompleteProps) {
  const [internalSelectedItems, setInternalSelectedItems] = useState<SearchItem[]>([]);
  const [inputValue, setInputValue] = useState('');
  const selectedItems = externalSelectedItems ?? internalSelectedItems;

  const filteredItems = useMemo(() => {
    return items.filter(
      item => !selectedItems.some(selectedItem => selectedItem.key === item.key)
    );
  }, [items, selectedItems]);

  const handleSelectionChange = (item: SearchItem) => {
    if (!selectedItems.find(selected => selected.key === item.key)) {
      const newSelectedItems = [...selectedItems, item];
      
      if (!externalSelectedItems) {
        setInternalSelectedItems(newSelectedItems);
      }
      
      onSelectionChange?.(newSelectedItems);
    }
  };

  const removeItem = (itemToRemove: SearchItem) => {
    const newSelectedItems = selectedItems.filter(item => item.key !== itemToRemove.key);
    
    if (!externalSelectedItems) {
      setInternalSelectedItems(newSelectedItems);
    }
    
    onSelectionChange?.(newSelectedItems);
    
    setInputValue('');
  };

  return (
    <div className="space-y-2">
      {isLoading ? (
        <div className='text-gray-600 text-lg'>Loading...</div>
      ) : (
        <HeroAutocomplete
          className={className}
          defaultItems={filteredItems}
          placeholder={placeholder}
          variant={variant}
          color={color}
          isVirtualized={isVirtualized}
          inputValue={inputValue}
          onInputChange={(value) => setInputValue(value)}
          onSelectionChange={(key) => {
            const selectedItem = filteredItems.find(item => item.key === key);
            if (selectedItem) {
              handleSelectionChange(selectedItem);
            }
          }}
          startContent={
            <Image 
              src="/images/sidebar/Magnifer.svg" 
              alt="Search" 
              width={25} 
              height={20} 
              className="absolute left-3 top-1/2 transform -translate-y-1/2 z-10 pointer-events-none"
            />
          }
          inputProps={{
            classNames: {
              input: 'ml-8 text-lg',
            }
          }}
        >
          {(item) => (
            <AutocompleteItem 
              key={item.key} 
              className="text-gray-600 text-lg"
            >
              {item.label}
            </AutocompleteItem>
          )}
        </HeroAutocomplete>
      )}

      {selectedItems.length > 0 && (
        <div className="flex flex-wrap gap-2 px-1 mt-[0.375rem] pb-[1.25rem]">
          {selectedItems.map((item) => (
            <div
              key={item.key}
              className="group flex items-center bg-gray-100 rounded px-4 py-1 text-sm hover:bg-[#DCCCEC] cursor-pointer"
            >
              <span className="mr-1 text-black">{item.label.toUpperCase()}</span>
              <button
                onClick={() => removeItem(item)}
                className="ml-1 text-gray-500 group-hover:text-gray-700"
              >
                <Image
                        src="/images/sidebar/cross.svg"
                        alt="Deselect"
                        width={12}
                        height={12}
                        className="opacity-70 cursor-pointer transition-all group-hover:invert"  
                        onClick={() => removeItem(item)}
                      />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export const stocks: SearchItem[] = [
  { label: "Apple", key: "apple", description: "Technology company" },
  { label: "Fries", key: "fries", description: "Popular side dish" },
  { label: "Ice", key: "ice", description: "Frozen water" },
  { label: "Bill", key: "bill", description: "Payment document" },
  { label: "SHO", key: "sho", description: "Stock or abbreviation" }
];

export default Autocomplete;
