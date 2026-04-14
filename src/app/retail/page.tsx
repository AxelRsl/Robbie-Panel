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
  FileSpreadsheet,
  Loader2,
} from "lucide-react";
import { useCollection } from "@/lib/useFirestore";
import { Collections } from "@/lib/firestore";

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

function parseCSV(text: string): Omit<Product, 'id'>[] {
  const lines = text.split('\n').filter(l => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
  const products: Omit<Product, 'id'>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => { row[h] = values[idx] || ''; });

    products.push({
      name: row.name || row.nombre || `Producto ${i}`,
      category: row.category || row.categoria || '',
      subcategory: row.subcategory || row.subcategoria || '',
      price: parseFloat(row.price || row.precio || '0') || 0,
      discount: parseInt(row.discount || row.descuento || '0') || 0,
      image: row.image || row.imagen || '',
      description: row.description || row.descripcion || '',
      ingredients: row.ingredients || row.ingredientes || '',
      tags: (row.tags || row.etiquetas || '').split(';').map(t => t.trim()).filter(Boolean),
      brand: row.brand || row.marca || 'GNC',
      sku: row.sku || '',
      inStock: (row.instock || row.stock || 'true').toLowerCase() !== 'false',
    });
  }
  return products;
}

const defaultProducts: Product[] = [
  {
    id: "1",
    name: "GNC Whey Protein 2lb",
    category: "Proteínas",
    price: 899,
    discount: 0,
    image: "",
    description: "Proteína de suero de leche, 24g por porción",
    inStock: true,
  },
  {
    id: "2",
    name: "GNC Mega Men Multivitamínico",
    category: "Vitaminas",
    price: 549,
    discount: 15,
    image: "",
    description: "Multivitamínico completo para hombres",
    inStock: true,
  },
  {
    id: "3",
    name: "GNC Creatina Monohidratada 300g",
    category: "Rendimiento",
    price: 459,
    discount: 0,
    image: "",
    description: "Creatina pura para fuerza y rendimiento",
    inStock: true,
  },
  {
    id: "4",
    name: "GNC Omega 3 Fish Oil",
    category: "Vitaminas",
    price: 399,
    discount: 20,
    image: "",
    description: "Aceite de pescado con EPA y DHA",
    inStock: false,
  },
  {
    id: "5",
    name: "GNC Total Lean Shake",
    category: "Control de Peso",
    price: 699,
    discount: 10,
    image: "",
    description: "Batido de proteína bajo en calorías",
    inStock: true,
  },
];

const categories = [
  "Todas",
  "Proteínas",
  "Vitaminas",
  "Rendimiento",
  "Control de Peso",
  "Aminoácidos",
];

export default function RetailPage() {
  const { items: fsItems, add: fsAdd, update: fsUpdate, remove: fsRemove } = useCollection<Product>(Collections.PRODUCTS);
  const [products, setProducts] = useState<Product[]>(defaultProducts);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("Todas");
  const [editing, setEditing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Product | null>(null);
  const [importing, setImporting] = useState(false);

  const handleCSVUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const parsed = parseCSV(text);
      let count = 0;
      for (const p of parsed) {
        const id = (p.sku || p.name.replace(/\s+/g, '_').toLowerCase() + '_' + Date.now() + '_' + count);
        await fsAdd(id, p as any);
        count++;
      }
      alert(`${count} productos importados correctamente`);
    } catch (err) {
      console.error('CSV import error:', err);
      alert('Error al importar CSV');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  useEffect(() => {
    if (fsItems.length > 0) setProducts(fsItems);
  }, [fsItems]);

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
    const isNew = !fsItems.find((p) => p.id === id);
    try {
      if (isNew) await fsAdd(id, data as any);
      else await fsUpdate(id, data as any);
    } catch (e) { console.error("Save failed:", e); }
    setProducts((prev) => prev.map((p) => (p.id === editForm.id ? editForm : p)));
    setEditing(null);
    setEditForm(null);
  };

  const handleDelete = async (id: string) => {
    try { await fsRemove(id); } catch (e) { console.error("Delete failed:", e); }
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAdd = () => {
    const newProduct: Product = {
      id: Date.now().toString(),
      name: "Nuevo Producto",
      category: "Proteínas",
      price: 0,
      discount: 0,
      image: "",
      description: "",
      inStock: true,
    };
    setProducts((prev) => [...prev, newProduct]);
    handleEdit(newProduct);
  };

  return (
    <div className="max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <ShoppingCart className="text-pink-600 dark:text-pink-400" size={24} />
          <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Retail Mode</h1>
          <span className="text-sm text-slate-500 dark:text-slate-400">
            {products.length} products
          </span>
        </div>
        <div className="flex items-center gap-2">
          <label className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm cursor-pointer transition-colors ${
            importing ? 'bg-slate-400 text-white' : 'bg-green-600 text-white hover:bg-green-700'
          }`}>
            {importing ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
            {importing ? 'Importing...' : 'Import CSV'}
            <input type="file" accept=".csv" className="hidden" onChange={handleCSVUpload} disabled={importing} />
          </label>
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
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-4 mb-4">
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
          <div className="flex items-center gap-2">
            {categories.map((cat) => (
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
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((product) => (
          <div
            key={product.id}
            className={`bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden ${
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
                  <select
                    className="border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                    value={editForm.category}
                    onChange={(e) =>
                      setEditForm({ ...editForm, category: e.target.value })
                    }
                  >
                    {categories
                      .filter((c) => c !== "Todas")
                      .map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                  </select>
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
                    placeholder="Price"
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
                <div className="flex items-center gap-2 mb-2">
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
