"use client";

import { useState, useEffect } from "react";
import {
  ShoppingCart,
  Plus,
  Pencil,
  Trash2,
  Search,
  Tag,
  X,
  Check,
  ImageIcon,
  DollarSign,
  Upload,
  Download,
  FileSpreadsheet,
  Loader2,
} from "lucide-react";
import { useProducts } from "@/lib/useRobotApi";
import { bulkCreateProducts, deleteAllProducts } from "@/lib/robotApi";

type Product = {
  id: string;
  name: string;
  category: string;
  subcategory?: string;
  price: number;
  discount: number;
  image: string;
  description: string;
  ingredients?: string;
  tags?: string[];
  brand?: string;
  sku?: string;
  inStock: boolean;
};

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++; // skip escaped quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCSV(text: string): Partial<Product>[] {
  const lines = text.split('\n').filter(l => l.trim());
  if (lines.length < 2) return [];
  
  // Keep original headers for matching (case-insensitive lookup)
  const rawHeaders = parseCSVLine(lines[0]);
  const products: Partial<Product>[] = [];

  // Helper to get value by header name (case-insensitive)
  const getValue = (row: Record<string, string>, ...keys: string[]): string => {
    for (const key of keys) {
      const found = Object.keys(row).find(k => k.toLowerCase() === key.toLowerCase());
      if (found && row[found]) return row[found];
    }
    return '';
  };

  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    const row: Record<string, string> = {};
    rawHeaders.forEach((h, idx) => { row[h] = values[idx] || ''; });

    // Parse discount from discountInfo (e.g., "15% OFF" -> 15)
    let discount = 0;
    const discountStr = getValue(row, 'discountInfo', 'discount');
    const discountMatch = discountStr.match(/(\d+)/);
    if (discountMatch) discount = parseInt(discountMatch[1]) || 0;

    // Build description from attributes
    const attrs = [
      getValue(row, 'attribute-1(eg:capacity)'),
      getValue(row, 'attribute-2(eg:color)'),
      getValue(row, 'attribute-3(eg:screenResolution)'),
      getValue(row, 'attribute-4(eg:weight)'),
      getValue(row, 'attribute-5(eg:size)')
    ].filter(Boolean).join(' | ');

    const subCat = getValue(row, 'subCategory', 'subcategory');
    const thirdCat = getValue(row, 'thirdCategory');

    products.push({
      id: getValue(row, 'productID', 'id') || undefined,
      name: getValue(row, 'productName', 'name', 'nombre') || `Producto ${i}`,
      category: getValue(row, 'mainCategory', 'category', 'categoria') || '',
      subcategory: subCat || thirdCat || '',
      price: parseFloat(getValue(row, 'currentPrice', 'price', 'precio') || '0') || 0,
      discount: discount,
      image: getValue(row, 'imageUrl1', 'image', 'imagen') || '',
      description: attrs || getValue(row, 'description', 'descripcion') || '',
      ingredients: getValue(row, 'ingredients', 'ingredientes') || '',
      tags: [subCat, thirdCat].filter(Boolean),
      brand: getValue(row, 'brand', 'marca') || 'GNC',
      sku: getValue(row, 'productID', 'sku') || '',
      inStock: (getValue(row, 'stockStatus', 'instock') || 'in stock').toLowerCase().includes('in stock'),
    });
  }
  return products;
}

export default function RetailPage() {
  const { items: apiProducts, add: apiAdd, update: apiUpdate, remove: apiRemove, refresh: apiRefresh, error: apiError, loading } = useProducts();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("Todas");
  const [editing, setEditing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Product | null>(null);
  const [importing, setImporting] = useState(false);
  
  // Use API products directly
  const products = apiProducts as Product[];

  // Dynamic categories
  const dynamicCategories = ["Todas", ...Array.from(new Set(products.map(p => p.category).filter(Boolean)))];

  const downloadTemplate = () => {
    const template = "productID,productName,mainCategory,subCategory,thirdCategory,imageUrl1,imageUrl2,imageUrl3,imageUrl4,imageUrl5,currentPrice,brand,videoUrl1,videoCover1,videoUrl2,videoCover2,videoUrl3,videoCover3,videoUrl4,videoCover4,videoUrl5,videoCover5,originalPrice,discountInfo,stockStatus,attribute-1(eg:capacity),attribute-2(eg:color),attribute-3(eg:screenResolution),attribute-4(eg:weight),attribute-5(eg:size)\n";
    const blob = new Blob([template], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'product_template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCSVUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const parsed = parseCSV(text);
      
      // Use bulk insert for better performance
      const result = await bulkCreateProducts(parsed as any[]);
      await apiRefresh();
      alert(`${result.count} productos importados correctamente`);
    } catch (err) {
      console.error('CSV import error:', err);
      alert('Error al importar CSV: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const filtered = products.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCategory =
      activeCategory === "Todas" || p.category === activeCategory;
    return matchSearch && matchCategory;
  });

  const handleEdit = (product: Product) => {
    setEditing(product.id);
    setEditForm({ ...product });
  };

  const handleSave = async () => {
    if (!editForm) return;
    const { id, ...data } = editForm;
    const isNew = !apiProducts.find((p) => p.id === id);
    try {
      if (isNew) await apiAdd(data as any);
      else await apiUpdate(id, data as any);
    } catch (e) { console.error("Save failed:", e); }
    setEditing(null);
    setEditForm(null);
  };

  const handleDelete = async (id: string) => {
    try { await apiRemove(id); } catch (e) { console.error("Delete failed:", e); }
  };

  const handleAdd = async () => {
    const newProduct: Partial<Product> = {
      name: "Nuevo Producto",
      category: "Proteínas",
      subcategory: "",
      price: 0,
      discount: 0,
      image: "",
      description: "",
      inStock: true,
    };
    try {
      await apiAdd(newProduct as any);
    } catch (e) { console.error("Add failed:", e); }
  };

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <ShoppingCart className="text-[#e91e63] dark:text-pink-400" size={24} />
          <h1 className="text-xl font-heading font-bold text-slate-800 dark:text-slate-100">Retail Mode</h1>
          <span className="text-sm text-slate-500 dark:text-slate-400">
            {products.length} products
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={downloadTemplate}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-md text-sm hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
          >
            <Download size={16} />
            Template CSV
          </button>
          <label className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm cursor-pointer transition-colors ${
            importing ? 'bg-slate-400 text-white' : 'bg-green-600 text-white hover:bg-green-700'
          }`}>
            {importing ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
            {importing ? 'Importing...' : 'Import CSV'}
            <input type="file" accept=".csv" className="hidden" onChange={handleCSVUpload} disabled={importing} />
          </label>
          <button
            onClick={async () => {
              if (window.confirm('¿Estás seguro de eliminar TODOS los productos? (Necesario para limpiar las categorías corruptas antes de volver a importar)')) {
                await deleteAllProducts();
                await apiRefresh();
              }
            }}
            className="flex items-center gap-1.5 px-4 py-2 bg-red-600/90 text-white rounded-md text-sm hover:bg-red-700 transition-colors"
          >
            <Trash2 size={16} />
            Limpiar BD
          </button>
          <button
            onClick={handleAdd}
            className="flex items-center gap-1.5 px-4 py-2 bg-pink-600 text-white rounded-md text-sm hover:bg-pink-700 transition-colors"
          >
            <Plus size={16} />
            Add Product
          </button>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="glass-panel rounded-xl p-4 mb-4">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <div className="flex-1 relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                className="w-full pl-9 pr-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 w-24">Categoría:</span>
              {dynamicCategories.slice(0, 5).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    activeCategory === cat
                      ? "bg-pink-600 text-white"
                      : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600"
                  }`}
                >
                  {cat}
                </button>
              ))}
              {dynamicCategories.length > 5 && (
                <select 
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors outline-none cursor-pointer border-none focus:ring-0 ${
                    !dynamicCategories.slice(0, 5).includes(activeCategory) 
                      ? "bg-pink-600 text-white" 
                      : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600"
                  }`}
                  value={!dynamicCategories.slice(0, 5).includes(activeCategory) ? activeCategory : ""}
                  onChange={(e) => {
                    if (e.target.value) setActiveCategory(e.target.value);
                  }}
                >
                  <option value="" disabled>Más categorías...</option>
                  {dynamicCategories.slice(5).map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((product) => (
          <div
            key={product.id}
            className={`glass-card rounded-xl overflow-hidden ${
              !product.inStock ? "opacity-60" : ""
            }`}
          >
            {/* Image placeholder */}
            <div className="h-36 bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center relative">
              <ImageIcon size={40} className="text-slate-300 dark:text-slate-500" />
              {product.discount > 0 && (
                <span className="absolute top-2 right-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded">
                  -{product.discount}%
                </span>
              )}
              {!product.inStock && (
                <span className="absolute top-2 left-2 bg-slate-600 text-white text-xs px-2 py-0.5 rounded">
                  Sin stock
                </span>
              )}
            </div>

            {/* Content */}
            {editing === product.id && editForm ? (
              <div className="p-4 space-y-2">
                <input
                  className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, name: e.target.value })
                  }
                  placeholder="Product name"
                />
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1 col-span-2">
                    <label className="text-[10px] text-slate-500 font-semibold uppercase">Categoría</label>
                    <input
                      className="border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                      value={editForm.category}
                      onChange={(e) =>
                        setEditForm({ ...editForm, category: e.target.value })
                      }
                      placeholder="Categoría"
                      list="categories-list"
                    />
                    <datalist id="categories-list">
                      {dynamicCategories.filter(c => c !== "Todas").map(c => <option key={c} value={c} />)}
                    </datalist>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    className="border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                    type="number"
                    value={editForm.price}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        price: Number(e.target.value),
                      })
                    }
                    placeholder="Precio"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    className="border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                    type="number"
                    value={editForm.discount}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        discount: Number(e.target.value),
                      })
                    }
                    placeholder="Discount %"
                  />
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={editForm.inStock}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          inStock: e.target.checked,
                        })
                      }
                    />
                    In Stock
                  </label>
                </div>
                <textarea
                  className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                  rows={2}
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="Description"
                />
                <div className="flex justify-end gap-1">
                  <button
                    onClick={handleSave}
                    className="p-1.5 text-green-600 hover:bg-green-50 rounded"
                  >
                    <Check size={16} />
                  </button>
                  <button
                    onClick={() => {
                      setEditing(null);
                      setEditForm(null);
                    }}
                    className="p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4">
                <div className="flex items-start justify-between mb-1">
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                    {product.name}
                  </h3>
                  <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                    <button
                      onClick={() => handleEdit(product)}
                      className="p-1 text-slate-400 hover:text-pink-600 rounded"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(product.id)}
                      className="p-1 text-slate-400 hover:text-red-600 rounded"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="text-xs bg-pink-50 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400 px-2 py-0.5 rounded">
                    {product.category}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 line-clamp-2">
                  {product.description}
                </p>
                <div className="flex items-center gap-2">
                  <DollarSign size={14} className="text-green-600" />
                  {product.discount > 0 ? (
                    <>
                      <span className="text-sm font-bold text-green-600">
                        $
                        {Math.round(
                          product.price * (1 - product.discount / 100)
                        )}
                      </span>
                      <span className="text-xs text-slate-400 line-through">
                        ${product.price}
                      </span>
                    </>
                  ) : (
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      ${product.price}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
