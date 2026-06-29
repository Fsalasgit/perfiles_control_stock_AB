import { useEffect, useMemo, useState } from 'react';
import './App.css';

const API_URL = 'https://script.google.com/macros/s/AKfycbyUjOjEsMur_vjMjsSJXVJcZRHCIkDL1RSGXd4PX6Kb2recP1A5S-7rvy62alEBAGp7lA/exec';

function App() {
  const [items, setItems] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [searchCode, setSearchCode] = useState('');
  const [searchItem, setSearchItem] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchStock() {
      try {
        setLoading(true);
        setError('');

        const response = await fetch(API_URL);
        const json = await response.json();

        if (!json.success) {
          throw new Error(json.message || 'Error al obtener stock');
        }

        const data = json.data || [];

        setItems(data);

        if (json.subcategories && json.subcategories.length > 0) {
          setSubcategories(json.subcategories);
        } else {
          const uniqueSubcategories = [
            ...new Set(
              data
                .map((item) => item.subcategory)
                .filter(Boolean)
            )
          ];

          setSubcategories(uniqueSubcategories);
        }
      } catch (err) {
        setError(err.message || 'Error inesperado al obtener stock');
      } finally {
        setLoading(false);
      }
    }

    fetchStock();
  }, []);

  const filteredItems = useMemo(() => {
    const codeSearch = searchCode.trim().toLowerCase();
    const itemSearch = searchItem.trim().toLowerCase();

    return items.filter((item) => {
      const itemCode = String(item.item_code || '').toLowerCase();
      const itemName = String(item.item || '').toLowerCase();
      const itemSubcategory = String(item.subcategory || '');
      const itemStock = Number(item.stock) || 0;

      const matchesCode =
        codeSearch === '' || itemCode.includes(codeSearch);

      const matchesItem =
        itemSearch === '' || itemName.includes(itemSearch);

      const matchesSubcategory =
        selectedSubcategory === '' || itemSubcategory === selectedSubcategory;

      const matchesStock =
        !onlyInStock || itemStock > 0;

      return matchesCode && matchesItem && matchesSubcategory && matchesStock;
    });
  }, [items, searchCode, searchItem, selectedSubcategory, onlyInStock]);

  return (
    <div className="app">
      <nav className="navbar">
        <div className="navbar-title">
          Stock de Perfiles
        </div>

        <div className="filters">
          <input
            type="text"
            placeholder="Buscar por código..."
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
          />

          <input
            type="text"
            placeholder="Buscar por item..."
            value={searchItem}
            onChange={(e) => setSearchItem(e.target.value)}
          />

          <select
            value={selectedSubcategory}
            onChange={(e) => setSelectedSubcategory(e.target.value)}
          >
            <option value="">Todas las subcategorías</option>

            {subcategories.map((subcategory) => (
              <option key={subcategory} value={subcategory}>
                {subcategory}
              </option>
            ))}
          </select>

          <label className="stock-check">
            <input
              type="checkbox"
              checked={onlyInStock}
              onChange={(e) => setOnlyInStock(e.target.checked)}
            />
            Mostrar solo en stock
          </label>
        </div>
      </nav>

      <main className="content">
        {loading && (
          <p className="status">Cargando stock...</p>
        )}

        {error && (
          <p className="error">Error: {error}</p>
        )}

        {!loading && !error && (
          <>
            <div className="summary">
              <strong>{filteredItems.length}</strong> perfiles encontrados
            </div>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Stock</th>
                    <th>Código</th>
                    <th>Item</th>
                    <th>Subcategoría</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredItems.map((item, index) => (
                    <tr key={`${item.item_id || item.item_code}-${index}`}>
                      <td className={Number(item.stock) <= 0 ? 'stock-zero' : 'stock'}>
                        {item.stock}
                      </td>
                      <td className="code">{item.item_code}</td>
                      <td>{item.item}</td>
                      <td>{item.subcategory}</td>
                    </tr>
                  ))}

                  {filteredItems.length === 0 && (
                    <tr>
                      <td colSpan="4" className="empty">
                        No se encontraron perfiles con esos filtros.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default App;