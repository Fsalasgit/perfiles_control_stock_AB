import { useEffect, useMemo, useState } from 'react';
import './App.css';

const API_URL =
  'https://script.google.com/macros/s/AKfycbyUjOjEsMur_vjMjsSJXVJcZRHCIkDL1RSGXd4PX6Kb2recP1A5S-7rvy62alEBAGp7lA/exec';

function App() {
  const [items, setItems] = useState([]);
  const [subcategories, setSubcategories] = useState([]);

  const [searchCode, setSearchCode] = useState('');
  const [searchItem, setSearchItem] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const [onlyInStock, setOnlyInStock] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedItemInfo, setSelectedItemInfo] = useState(null);

  const [sortConfig, setSortConfig] = useState({
    key: '',
    direction: 'asc'
  });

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

  const sortedItems = useMemo(() => {
    if (!sortConfig.key) {
      return filteredItems;
    }

    const sorted = [...filteredItems];

    sorted.sort((a, b) => {
      let valueA = a[sortConfig.key];
      let valueB = b[sortConfig.key];

      if (sortConfig.key === 'stock') {
        valueA = Number(valueA) || 0;
        valueB = Number(valueB) || 0;

        return sortConfig.direction === 'asc'
          ? valueA - valueB
          : valueB - valueA;
      }

      valueA = String(valueA || '').toLowerCase();
      valueB = String(valueB || '').toLowerCase();

      const comparison = valueA.localeCompare(valueB, 'es', {
        numeric: true,
        sensitivity: 'base'
      });

      return sortConfig.direction === 'asc'
        ? comparison
        : comparison * -1;
    });

    return sorted;
  }, [filteredItems, sortConfig]);

  const handleSort = (key) => {
    setSortConfig((currentSort) => {
      if (currentSort.key === key) {
        return {
          key,
          direction: currentSort.direction === 'asc' ? 'desc' : 'asc'
        };
      }

      return {
        key,
        direction: 'asc'
      };
    });
  };

  const getSortIcon = (key) => {
    if (sortConfig.key !== key) {
      return '↕';
    }

    return sortConfig.direction === 'asc' ? '↑' : '↓';
  };

  const handleOpenModal = (event, item) => {
    event.preventDefault();
    event.stopPropagation();

    setSelectedItemInfo({
      stock: item.stock,
      item_code: item.item_code,
      item: item.item,
      subcategory: item.subcategory
    });
  };

  const handleCloseModal = () => {
    setSelectedItemInfo(null);
  };

  return (
    <div className="app">
      <nav className="navbar">
        <div className="navbar-header">
          <div className="navbar-title">
            Stock de Perfiles
          </div>

          <button
            type="button"
            className="menu-button"
            onClick={() => setMenuOpen((current) => !current)}
            aria-label={menuOpen ? 'Cerrar filtros' : 'Abrir filtros'}
            aria-expanded={menuOpen}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>

        <div className={`filters ${menuOpen ? 'filters-open' : ''}`}>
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
              <strong>{sortedItems.length}</strong> perfiles encontrados
            </div>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th className="info-col">
                      Info
                    </th>
                    <th>
                      <button
                        type="button"
                        className="sort-button"
                        onClick={() => handleSort('stock')}
                      >
                        Stock <span>{getSortIcon('stock')}</span>
                      </button>
                    </th>

                    <th>
                      <button
                        type="button"
                        className="sort-button"
                        onClick={() => handleSort('item_code')}
                      >
                        Código <span>{getSortIcon('item_code')}</span>
                      </button>
                    </th>

                    <th className="item-col">
                      <button
                        type="button"
                        className="sort-button"
                        onClick={() => handleSort('item')}
                      >
                        Item <span>{getSortIcon('item')}</span>
                      </button>
                    </th>

                    <th className="subcategory-col">
                      <button
                        type="button"
                        className="sort-button"
                        onClick={() => handleSort('subcategory')}
                      >
                        Subcategoría <span>{getSortIcon('subcategory')}</span>
                      </button>
                    </th>

                    
                  </tr>
                </thead>

                <tbody>
                  {sortedItems.map((item, index) => (
                    
                    <tr key={`${item.item_id || item.item_code}-${index}`}>
                      <td className="info-col">
                        <button
                          type="button"
                          className="info-button"
                          onClick={(event) => handleOpenModal(event, item)}
                          style={{
                            width: '30px',
                            height: '30px',
                            borderRadius: '50%',
                            border: '1px solid #072e5b',
                            background: '#ffffff',
                            color: '#072e5b',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                            position: 'relative',
                            zIndex: 20
                          }}
                        >
                          i
                        </button>
                      </td>
                      <td className={Number(item.stock) <= 0 ? 'stock-zero' : 'stock'}>
                        {item.stock}
                      </td>

                      <td className="code">
                        {item.item_code}
                      </td>

                      <td className="item-col item-cell" title={item.item}>
                        {item.item}
                      </td>

                      <td className="subcategory-col">
                        {item.subcategory}
                      </td>

                      
                    </tr>
                  ))}

                  {sortedItems.length === 0 && (
                    <tr>
                      <td colSpan="5" className="empty">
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

      {selectedItemInfo !== null && (
        <div
          onClick={handleCloseModal}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999999,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '460px',
              background: '#ffffff',
              borderRadius: '14px',
              overflow: 'hidden',
              boxShadow: '0 20px 40px rgba(0,0,0,0.3)'
            }}
          >
            <div
              style={{
                background: '#8b1c0e',
                color: '#ffffff',
                padding: '16px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <h2
                style={{
                  margin: 0,
                  color: '#ffffff',
                  fontSize: '18px'
                }}
              >
                Detalle del perfil
              </h2>

              <button
                type="button"
                onClick={handleCloseModal}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#ffffff',
                  fontSize: '30px',
                  lineHeight: 1,
                  cursor: 'pointer'
                }}
              >
                ×
              </button>
            </div>

            <div style={{ padding: '18px' }}>
              <div style={modalRowStyle}>
                <span style={modalLabelStyle}>Stock</span>
                <strong style={modalValueStyle}>{selectedItemInfo.stock}</strong>
              </div>

              <div style={modalRowStyle}>
                <span style={modalLabelStyle}>Código</span>
                <strong style={modalValueStyle}>{selectedItemInfo.item_code}</strong>
              </div>

              <div style={modalRowStyle}>
                <span style={modalLabelStyle}>Item</span>
                <strong style={modalValueStyle}>{selectedItemInfo.item}</strong>
              </div>

              <div style={modalRowStyle}>
                <span style={modalLabelStyle}>Subcategoría</span>
                <strong style={modalValueStyle}>
                  {selectedItemInfo.subcategory || '-'}
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const modalRowStyle = {
  display: 'grid',
  gridTemplateColumns: '110px 1fr',
  gap: '12px',
  padding: '12px 0',
  borderBottom: '1px solid #e5e7eb'
};

const modalLabelStyle = {
  color: '#6b7280',
  fontSize: '14px'
};

const modalValueStyle = {
  color: '#111827',
  fontSize: '14px',
  wordBreak: 'break-word'
};

export default App;