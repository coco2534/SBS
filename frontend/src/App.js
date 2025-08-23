import React, { useState, useEffect } from 'react';
import './App.css';

// API Base URL - Use proxy in development, direct in production
const API_BASE = '';  // Empty string uses proxy in development

function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [user, setUser] = useState(null);
  const [loginForm, setLoginForm] = useState({ username: 'admin', password: 'admin123' });
  const [loading, setLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('Checking...');
  const [activeTab, setActiveTab] = useState('products');
  const [sales, setSales] = useState([]);
  const [newProduct, setNewProduct] = useState({
    name: '',
    quantity: '',
    price: '',
    manufacturing_date: '',
    days_to_expiry: '',
    perishability: ''
  });

  useEffect(() => {
    testConnection();
    // Load products immediately on startup (no login required)
    loadProducts();
  }, []);

  // Test backend connection
  const testConnection = async () => {
    try {
      console.log('🔍 Testing backend connection...');
      const response = await fetch(`${API_BASE}/api/health`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ Backend connected:', data);
        setConnectionStatus('Connected ✅');
      } else {
        console.error('❌ Backend error:', response.status);
        setConnectionStatus(`Error ${response.status}`);
      }
    } catch (error) {
      console.error('❌ Connection failed:', error);
      setConnectionStatus('Failed ❌');
    }
  };

  const loadProducts = async () => {
    try {
      setLoading(true);
      console.log('🔍 Loading products from:', `${API_BASE}/api/products`);
      const response = await fetch(`${API_BASE}/api/products`);
      
      console.log('📦 Products response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('📦 Products response data:', data);
        setProducts(Array.isArray(data) ? data : []);
        console.log('📦 Products loaded:', Array.isArray(data) ? data.length : 0);
      } else {
        const errorText = await response.text();
        console.error('Failed to load products:', response.status, errorText);
        setProducts([]);
      }
    } catch (error) {
      console.error('Error loading products:', error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      console.log('🔐 Attempting login...');
      
      // Create FormData for OAuth2PasswordRequestForm
      const formData = new FormData();
      formData.append('username', loginForm.username);
      formData.append('password', loginForm.password);
      
      const response = await fetch(`${API_BASE}/api/login`, {
        method: 'POST',
        body: formData,
      });
      
      if (response.ok) {
        const userData = await response.json();
        setUser({
          username: loginForm.username,
          role: loginForm.username === 'admin' ? 'admin' : 'public',
          token: userData.access_token
        });
        console.log('✅ Login successful:', userData);
        await loadProducts();
        alert(`Welcome, ${loginForm.username}!`);
      } else {
        const errorData = await response.json();
        console.error('Login failed:', errorData);
        alert(errorData.detail || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      alert('Login failed. Check console for details.');
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (product) => {
    const existingItem = cart.find(item => item.id === product.id);
    if (existingItem) {
      setCart(cart.map(item => 
        item.id === product.id 
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
    alert(`Added ${product.name} to cart!`);
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId));
  };

  const checkout = async () => {
    if (cart.length === 0) {
      alert('Cart is empty!');
      return;
    }
    
    if (!user) {
      alert('Please login to complete your purchase!');
      return;
    }
    
    try {
      setLoading(true);
      
      // Add authentication headers
      const headers = {
        'Content-Type': 'application/json',
      };
      
      // Add Authorization header if user is logged in
      if (user && user.token) {
        headers['Authorization'] = `Bearer ${user.token}`;
      }
      
      const response = await fetch(`${API_BASE}/api/sales`, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          items: cart.map(item => ({
            product_id: item.id,
            quantity: item.quantity
          })),
          customer_name: user?.username || 'Public User'
        }),
      });
      
      if (response.ok) {
        const result = await response.json();
        alert(`🎉 Purchase successful!\nTotal: Rs ${result.total_amount.toFixed(2)}`);
        setCart([]);
        await loadProducts();
      } else {
        const errorData = await response.json();
        if (response.status === 401) {
          alert('Session expired. Please login again.');
          setUser(null);
        } else {
          alert(errorData.detail || 'Checkout failed');
        }
      }
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Checkout failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadSales = async () => {
    if (!user || user.role !== 'admin') return;
    
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/sales`, {
        headers: {
          'Authorization': `Bearer ${user.token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setSales(data);
      } else {
        console.error('Failed to load sales:', response.status);
      }
    } catch (error) {
      console.error('Error loading sales:', error);
    } finally {
      setLoading(false);
    }
  };

  const addProduct = async (e) => {
    e.preventDefault();
    if (!user || user.role !== 'admin') return;

    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`
        },
        body: JSON.stringify({
          ...newProduct,
          quantity: parseInt(newProduct.quantity),
          price: parseFloat(newProduct.price),
          days_to_expiry: parseInt(newProduct.days_to_expiry),
          perishability: parseInt(newProduct.perishability)
        })
      });

      if (response.ok) {
        setNewProduct({
          name: '',
          quantity: '',
          price: '',
          manufacturing_date: '',
          days_to_expiry: '',
          perishability: ''
        });
        await loadProducts();
        alert('Product added successfully!');
      } else {
        const errorData = await response.json();
        alert(errorData.detail || 'Failed to add product');
      }
    } catch (error) {
      console.error('Add product error:', error);
      alert('Failed to add product. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const updateProduct = async (productId, updates) => {
    if (!user || user.role !== 'admin') return;

    try {
      const response = await fetch(`${API_BASE}/products/${productId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`
        },
        body: JSON.stringify(updates)
      });

      if (response.ok) {
        await loadProducts();
        alert('Product updated successfully!');
      } else {
        const errorData = await response.json();
        alert(errorData.detail || 'Failed to update product');
      }
    } catch (error) {
      console.error('Update product error:', error);
      alert('Failed to update product. Please try again.');
    }
  };

  const deleteProduct = async (productId) => {
    if (!user || user.role !== 'admin') return;

    if (('Are you sure you want to delete this product?')) return;

    try {
      const response = await fetch(`${API_BASE}/products/${productId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${user.token}`
        }
      });

      if (response.ok) {
        await loadProducts();
        alert('Product deleted successfully!');
      } else {
        const errorData = await response.json();
        alert(errorData.detail || 'Failed to delete product');
      }
    } catch (error) {
      console.error('Delete product error:', error);
      alert('Failed to delete product. Please try again.');
    }
  };

  // Load sales when switching to admin and sales tab
  useEffect(() => {
    if (user && user.role === 'admin' && activeTab === 'sales') {
      loadSales();
    }
  }, [user, activeTab]);

  const cartTotal = cart.reduce((total, item) => {
    const discountedPrice = item.price * (1 - (item.dynamic_discount || 0) / 100);
    return total + (discountedPrice * item.quantity);
  }, 0);

  const totalSavings = cart.reduce((savings, item) => {
    const originalPrice = item.price * item.quantity;
    const discountAmount = originalPrice * ((item.dynamic_discount || 0) / 100);
    return savings + discountAmount;
  }, 0);

  return (
    <div className="App">
      <header className="App-header">
        <h1>🛒 Smart Billing System</h1>
        <p>Dynamic Pricing • Inventory Management • Smart Analytics</p>
        <p style={{fontSize: '14px', opacity: 0.8}}>
          Backend: {connectionStatus} | Products: {products.length}
        </p>
      </header>

      {!user ? (
        <div>
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '20px',
            flexWrap: 'wrap',
            marginBottom: '20px'
          }}>
            <div style={{
              background: 'white',
              padding: '30px',
              borderRadius: '10px',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
              minWidth: '300px'
            }}>
              <h3>Login to Smart Billing System</h3>
              <form onSubmit={handleLogin}>
                <input
                  type="text"
                  placeholder="Username (admin or public)"
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({...loginForm, username: e.target.value})}
                  required
                />
                <input
                  type="password"
                  placeholder="Password (admin123 or public123)"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                  required
                />
                <button type="submit" disabled={loading}>
                  {loading ? 'Logging in...' : 'Login'}
                </button>
              </form>
              <div style={{marginTop: '15px', fontSize: '14px', color: '#666'}}>
                <strong>Test Accounts:</strong><br/>
                Admin: admin / admin123<br/>
                Public: public / public123
              </div>
            </div>
          </div>

          {/* Show products even without login */}
          <div style={{ marginBottom: '20px' }}>
            <h2>Available Products ({products.length})</h2>
            {loading ? (
              <div className="loading">Loading products...</div>
            ) : (
              <div className="products-grid">
                {products.length === 0 ? (
                  <p style={{ textAlign: 'center', color: '#666', padding: '40px', gridColumn: '1 / -1' }}>
                    No products available. Please check if the backend is running and products are loaded.
                  </p>
                ) : (
                  products.map(product => (
                    <div key={product.id} className={`product-card ${product.dynamic_discount > 0 ? 'discount' : ''}`}>
                      <h3>{product.name}</h3>
                      <div style={{ margin: '10px 0' }}>
                        <p><strong>Price:</strong> Rs {product.price.toFixed(2)}</p>
                        <p><strong>Stock:</strong> {product.quantity} units</p>
                        <p><strong>Expires:</strong> {new Date(product.expiry_date).toLocaleDateString()}</p>
                        {product.dynamic_discount > 0 && (
                          <div className="discount-badge">
                            {product.dynamic_discount}% OFF
                          </div>
                        )}
                        <p style={{ color: '#28a745', fontWeight: 'bold' }}>
                          Final Price: Rs {(product.price * (1 - (product.dynamic_discount || 0) / 100)).toFixed(2)}
                        </p>
                      </div>
                      <button disabled style={{ background: '#6c757d', cursor: 'not-allowed', margin: 0 }}>
                        Login to Purchase
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'white',
            padding: '15px 20px',
            borderRadius: '8px',
            marginBottom: '20px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <span>Welcome, <strong>{user.username}</strong> ({user.role})</span>
            <button
              onClick={() => setUser(null)}
              style={{
                width: 'auto',
                padding: '8px 16px',
                background: '#dc3545',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                margin: 0
              }}
            >
              Logout
            </button>
          </div>

          {/* Navigation Tabs */}
          <div style={{
            display: 'flex',
            gap: '10px',
            marginBottom: '20px',
            borderBottom: '2px solid #eee',
            background: 'white',
            padding: '15px 20px',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <button
              onClick={() => setActiveTab('products')}
              style={{
                padding: '10px 20px',
                background: activeTab === 'products' ? '#667eea' : 'transparent',
                color: activeTab === 'products' ? 'white' : '#667eea',
                border: `2px solid #667eea`,
                borderRadius: '5px',
                cursor: 'pointer',
                margin: 0
              }}
            >
              🛍️ Products
            </button>
            <button
              onClick={() => setActiveTab('cart')}
              style={{
                padding: '10px 20px',
                background: activeTab === 'cart' ? '#667eea' : 'transparent',
                color: activeTab === 'cart' ? 'white' : '#667eea',
                border: `2px solid #667eea`,
                borderRadius: '5px',
                cursor: 'pointer',
                margin: 0
              }}
            >
              🛒 Cart ({cart.length})
            </button>
            {user.role === 'admin' && (
              <>
                <button
                  onClick={() => setActiveTab('manage')}
                  style={{
                    padding: '10px 20px',
                    background: activeTab === 'manage' ? '#667eea' : 'transparent',
                    color: activeTab === 'manage' ? 'white' : '#667eea',
                    border: `2px solid #667eea`,
                    borderRadius: '5px',
                    cursor: 'pointer',
                    margin: 0
                  }}
                >
                  ⚙️ Manage Products
                </button>
                <button
                  onClick={() => setActiveTab('sales')}
                  style={{
                    padding: '10px 20px',
                    background: activeTab === 'sales' ? '#667eea' : 'transparent',
                    color: activeTab === 'sales' ? 'white' : '#667eea',
                    border: `2px solid #667eea`,
                    borderRadius: '5px',
                    cursor: 'pointer',
                    margin: 0
                  }}
                >
                  📊 Sales Reports
                </button>
              </>
            )}
          </div>

          {/* Tab Content */}
          {activeTab === 'products' && (
            <div style={{ display: 'grid', gridTemplateColumns: user.role === 'admin' ? '1fr' : '2fr 1fr', gap: '20px' }}>
              <div>
                <h2>Products ({products.length})</h2>
                {loading ? (
                  <div className="loading">Loading products...</div>
                ) : (
                  <div className="products-grid">
                    {products.map(product => (
                      <div key={product.id} className={`product-card ${product.dynamic_discount > 0 ? 'discount' : ''}`}>
                        <h3>{product.name}</h3>
                        <div style={{ margin: '10px 0' }}>
                          <p><strong>Price:</strong> Rs {product.price.toFixed(2)}</p>
                          <p><strong>Stock:</strong> {product.quantity} units</p>
                          <p><strong>Expires:</strong> {new Date(product.expiry_date).toLocaleDateString()}</p>
                          {product.dynamic_discount > 0 && (
                            <div className="discount-badge">
                              {product.dynamic_discount.toFixed(1)}% OFF
                            </div>
                          )}
                          <p style={{ color: '#28a745', fontWeight: 'bold' }}>
                            Final Price: Rs {(product.price * (1 - (product.dynamic_discount || 0) / 100)).toFixed(2)}
                          </p>
                        </div>
                        <button
                          onClick={() => addToCart(product)}
                          disabled={product.quantity === 0}
                          style={{
                            background: product.quantity === 0 ? '#6c757d' : 'linear-gradient(45deg, #667eea, #764ba2)',
                            cursor: product.quantity === 0 ? 'not-allowed' : 'pointer',
                            margin: 0
                          }}
                        >
                          {product.quantity === 0 ? 'Out of Stock' : 'Add to Cart'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'cart' && (
            <div>
              <h2>Cart ({cart.length} items)</h2>
              <div style={{
                background: 'white',
                padding: '20px',
                borderRadius: '10px',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
              }}>
                {cart.length === 0 ? (
                  <p style={{ textAlign: 'center', color: '#666' }}>Your cart is empty</p>
                ) : (
                  <div>
                    {cart.map(item => (
                      <div key={item.id} className="cart-item">
                        <div>
                          <strong>{item.name}</strong><br/>
                          <small>Qty: {item.quantity} × Rs {item.price.toFixed(2)}</small><br/>
                          {item.dynamic_discount > 0 && (
                            <small style={{ color: '#28a745' }}>
                              Discount: {item.dynamic_discount}%
                            </small>
                          )}
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div>Rs {(item.price * item.quantity * (1 - (item.dynamic_discount || 0) / 100)).toFixed(2)}</div>
                          <button
                            onClick={() => removeFromCart(item.id)}
                            style={{
                              width: 'auto',
                              background: '#dc3545',
                              color: 'white',
                              border: 'none',
                              padding: '4px 8px',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '12px',
                              marginTop: '5px',
                              margin: '5px 0 0 0'
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                    <div className="cart-total">
                      {totalSavings > 0 && (
                        <div style={{ color: '#28a745', fontWeight: 'bold', marginBottom: '10px' }}>
                          Total Savings: Rs {totalSavings.toFixed(2)}
                        </div>
                      )}
                      <div style={{ fontSize: '1.2em', fontWeight: 'bold', marginBottom: '15px' }}>
                        Total: Rs {cartTotal.toFixed(2)}
                      </div>
                      <button
                        onClick={checkout}
                        disabled={loading}
                        style={{
                          background: loading ? '#ccc' : '#28a745',
                          cursor: loading ? 'not-allowed' : 'pointer',
                          margin: 0
                        }}
                      >
                        {loading ? 'Processing...' : 'Checkout'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'manage' && user.role === 'admin' && (
            <div>
              <h2>Manage Products</h2>
              
              {/* Add New Product Form */}
              <div style={{
                background: 'white',
                padding: '30px',
                borderRadius: '10px',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                marginBottom: '30px'
              }}>
                <h3>Add New Product</h3>
                <form onSubmit={addProduct} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '15px', marginTop: '20px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Product Name</label>
                    <input
                      type="text"
                      value={newProduct.name}
                      onChange={(e) => setNewProduct({...newProduct, name: e.target.value})}
                      required
                      style={{ margin: 0 }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Quantity</label>
                    <input
                      type="number"
                      value={newProduct.quantity}
                      onChange={(e) => setNewProduct({...newProduct, quantity: e.target.value})}
                      min="1"
                      required
                      style={{ margin: 0 }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Price (Rs)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={newProduct.price}
                      onChange={(e) => setNewProduct({...newProduct, price: e.target.value})}
                      min="0"
                      required
                      style={{ margin: 0 }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Manufacturing Date</label>
                    <input
                      type="date"
                      value={newProduct.manufacturing_date}
                      onChange={(e) => setNewProduct({...newProduct, manufacturing_date: e.target.value})}
                      required
                      style={{ margin: 0 }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Days to Expiry</label>
                    <input
                      type="number"
                      value={newProduct.days_to_expiry}
                      onChange={(e) => setNewProduct({...newProduct, days_to_expiry: e.target.value})}
                      min="1"
                      required
                      style={{ margin: 0 }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Perishability (1-10)</label>
                    <input
                      type="number"
                      value={newProduct.perishability}
                      onChange={(e) => setNewProduct({...newProduct, perishability: e.target.value})}
                      min="1"
                      max="10"
                      required
                      style={{ margin: 0 }}
                    />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <button type="submit" disabled={loading} style={{ margin: 0, background: '#28a745' }}>
                      {loading ? 'Adding...' : 'Add Product'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Existing Products Management */}
              <div>
                <h3>Existing Products</h3>
                <div style={{
                  display: 'grid',
                  gap: '15px',
                  marginTop: '20px'
                }}>
                  {products.map(product => (
                    <ProductManageCard 
                      key={product.id} 
                      product={product} 
                      onUpdate={updateProduct}
                      onDelete={deleteProduct}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'sales' && user.role === 'admin' && (
            <div>
              <h2>Sales Reports</h2>
              <div style={{
                background: 'white',
                padding: '20px',
                borderRadius: '10px',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                marginBottom: '20px'
              }}>
                <h3>Sales Summary</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', margin: '20px 0' }}>
                  <div style={{ textAlign: 'center', padding: '20px', background: '#f8f9fa', borderRadius: '8px' }}>
                    <h4>Total Sales</h4>
                    <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#667eea' }}>{sales.length}</p>
                  </div>
                  <div style={{ textAlign: 'center', padding: '20px', background: '#f8f9fa', borderRadius: '8px' }}>
                    <h4>Total Revenue</h4>
                    <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#28a745' }}>
                      Rs {sales.reduce((sum, sale) => sum + sale.total_amount, 0).toFixed(2)}
                    </p>
                  </div>
                  <div style={{ textAlign: 'center', padding: '20px', background: '#f8f9fa', borderRadius: '8px' }}>
                    <h4>Total Savings</h4>
                    <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#e67e22' }}>
                      Rs {sales.reduce((sum, sale) => sum + (sale.total_savings || 0), 0).toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="loading">Loading sales data...</div>
              ) : (
                <div style={{
                  background: 'white',
                  borderRadius: '10px',
                  boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                  overflow: 'hidden'
                }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead style={{ background: '#f8f9fa' }}>
                      <tr>
                        <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>Sale ID</th>
                        <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>Customer</th>
                        <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>Date</th>
                        <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>Items</th>
                        <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>Amount</th>
                        <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>Savings</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sales.length === 0 ? (
                        <tr>
                          <td colSpan="6" style={{ padding: '40px', textAlign: 'center', color: '#666' }}>
                            No sales recorded yet
                          </td>
                        </tr>
                      ) : (
                        sales.map(sale => (
                          <tr key={sale.id}>
                            <td style={{ padding: '15px', borderBottom: '1px solid #eee' }}>#{sale.id}</td>
                            <td style={{ padding: '15px', borderBottom: '1px solid #eee' }}>{sale.customer_name}</td>
                            <td style={{ padding: '15px', borderBottom: '1px solid #eee' }}>
                              {new Date(sale.sale_date).toLocaleDateString()}
                            </td>
                            <td style={{ padding: '15px', borderBottom: '1px solid #eee' }}>{sale.items?.length || 0}</td>
                            <td style={{ padding: '15px', borderBottom: '1px solid #eee' }}>Rs {sale.total_amount.toFixed(2)}</td>
                            <td style={{ padding: '15px', borderBottom: '1px solid #eee' }}>Rs {(sale.total_savings || 0).toFixed(2)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Product Management Card Component
function ProductManageCard({ product, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState({
    quantity: product.quantity,
    price: product.price,
    perishability: product.perishability
  });

  const handleUpdate = () => {
    onUpdate(product.id, {
      quantity: parseInt(editData.quantity),
      price: parseFloat(editData.price),
      perishability: parseInt(editData.perishability)
    });
    setEditing(false);
  };

  return (
    <div style={{
      background: 'white',
      padding: '20px',
      borderRadius: '10px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      border: '1px solid #eee'
    }}>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 150px', gap: '15px', alignItems: 'center' }}>
        <div>
          <h4>{product.name}</h4>
          <small>Discount: {product.dynamic_discount.toFixed(1)}%</small>
        </div>
        <div>
          <label style={{ fontSize: '12px', color: '#666' }}>Quantity</label>
          {editing ? (
            <input
              type="number"
              value={editData.quantity}
              onChange={(e) => setEditData({...editData, quantity: e.target.value})}
              style={{ width: '80px', padding: '5px', margin: 0 }}
            />
          ) : (
            <div>{product.quantity}</div>
          )}
        </div>
        <div>
          <label style={{ fontSize: '12px', color: '#666' }}>Price</label>
          {editing ? (
            <input
              type="number"
              step="0.01"
              value={editData.price}
              onChange={(e) => setEditData({...editData, price: e.target.value})}
              style={{ width: '80px', padding: '5px', margin: 0 }}
            />
          ) : (
            <div>Rs {product.price}</div>
          )}
        </div>
        <div>
          <label style={{ fontSize: '12px', color: '#666' }}>Perishability</label>
          {editing ? (
            <input
              type="number"
              min="1"
              max="10"
              value={editData.perishability}
              onChange={(e) => setEditData({...editData, perishability: e.target.value})}
              style={{ width: '60px', padding: '5px', margin: 0 }}
            />
          ) : (
            <div>{product.perishability}/10</div>
          )}
        </div>
        <div>
          <small>Expires: {new Date(product.expiry_date).toLocaleDateString()}</small>
        </div>
        <div style={{ display: 'flex', gap: '5px' }}>
          {editing ? (
            <>
              <button
                onClick={handleUpdate}
                style={{ padding: '5px 10px', background: '#28a745', color: 'white', border: 'none', borderRadius: '3px', cursor: 'pointer', fontSize: '12px', margin: 0 }}
              >
                Save
              </button>
              <button
                onClick={() => setEditing(false)}
                style={{ padding: '5px 10px', background: '#6c757d', color: 'white', border: 'none', borderRadius: '3px', cursor: 'pointer', fontSize: '12px', margin: 0 }}
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setEditing(true)}
                style={{ padding: '5px 10px', background: '#007bff', color: 'white', border: 'none', borderRadius: '3px', cursor: 'pointer', fontSize: '12px', margin: 0 }}
              >
                Edit
              </button>
              <button
                onClick={() => onDelete(product.id)}
                style={{ padding: '5px 10px', background: '#dc3545', color: 'white', border: 'none', borderRadius: '3px', cursor: 'pointer', fontSize: '12px', margin: 0 }}
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
