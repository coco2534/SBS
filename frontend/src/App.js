import React, { useState, useEffect } from 'react';
import './App.css';

// API Base URL - Make sure this matches your backend
const API_BASE = process.env.NODE_ENV === 'development' 
  ? 'http://localhost:8000' 
  : 'http://localhost:8000';

function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [user, setUser] = useState(null);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('Checking...');

  useEffect(() => {
    testConnection();
    // Pre-fill login forms for easier testing
    setLoginForm({ username: 'admin', password: 'admin123' });
  }, []);

  // Test backend connection
  const testConnection = async () => {
    try {
      console.log('🔍 Testing backend connection...');
      const response = await fetch(`${API_BASE}/`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ Backend connected:', data);
        setConnectionStatus('Connected ✅');
        await loadProducts();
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
      const response = await fetch(`${API_BASE}/api/products`);
      
      if (response.ok) {
        const data = await response.json();
        setProducts(data);
        console.log('📦 Products loaded:', data.length);
      } else {
        console.error('Failed to load products:', response.status);
      }
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      console.log('🔐 Attempting login...');
      
      const response = await fetch(`${API_BASE}/api/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(loginForm),
      });
      
      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
        console.log('✅ Login successful:', userData);
        await loadProducts();
        alert(`Welcome, ${userData.username}!`);
      } else {
        const errorData = await response.json();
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
    
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/api/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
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
        alert(`🎉 Purchase successful!\nTotal: Rs ${result.total_amount.toFixed(2)}\nSavings: Rs ${result.total_savings.toFixed(2)}`);
        setCart([]);
        await loadProducts();
      } else {
        const errorData = await response.json();
        alert(errorData.detail || 'Checkout failed');
      }
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Checkout failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const cartTotal = cart.reduce((total, item) => {
    const discountedPrice = item.price * (1 - item.dynamic_discount / 100);
    return total + (discountedPrice * item.quantity);
  }, 0);

  const totalSavings = cart.reduce((savings, item) => {
    const originalPrice = item.price * item.quantity;
    const discountAmount = originalPrice * (item.dynamic_discount / 100);
    return savings + discountAmount;
  }, 0);

  return (
    <div className="App">
      <header className="App-header" style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: '30px',
        color: 'white',
        textAlign: 'center',
        borderRadius: '10px',
        marginBottom: '20px'
      }}>
        <h1>🛒 Smart Billing System</h1>
        <p>Dynamic Pricing • Inventory Management • Smart Analytics</p>
        <p style={{fontSize: '14px', opacity: 0.8}}>
          Backend: {connectionStatus} | Products: {products.length}
        </p>
      </header>

      {!user ? (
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
            <h3>Login</h3>
            <form onSubmit={handleLogin}>
              <input
                type="text"
                placeholder="Username (admin or public)"
                value={loginForm.username}
                onChange={(e) => setLoginForm({...loginForm, username: e.target.value})}
                style={{
                  width: '100%',
                  padding: '12px',
                  margin: '10px 0',
                  border: '2px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
                required
              />
              <input
                type="password"
                placeholder="Password (admin123 or public123)"
                value={loginForm.password}
                onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                style={{
                  width: '100%',
                  padding: '12px',
                  margin: '10px 0',
                  border: '2px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
                required
              />
              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: loading ? '#ccc' : 'linear-gradient(45deg, #667eea, #764ba2)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '16px',
                  cursor: loading ? 'not-allowed' : 'pointer'
                }}
              >
                {loading ? 'Logging in...' : 'Login'}
              </button>
            </form>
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
                padding: '8px 16px',
                background: '#dc3545',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Logout
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
            <div>
              <h2>Products ({products.length})</h2>
              {loading ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>Loading...</div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                  gap: '20px'
                }}>
                  {products.map(product => (
                    <div key={product.id} style={{
                      background: 'white',
                      padding: '20px',
                      borderRadius: '10px',
                      boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                      border: product.dynamic_discount > 0 ? '2px solid #28a745' : '1px solid #ddd'
                    }}>
                      <h3>{product.name}</h3>
                      <div style={{ margin: '10px 0' }}>
                        <p><strong>Price:</strong> Rs {product.price.toFixed(2)}</p>
                        <p><strong>Stock:</strong> {product.quantity} units</p>
                        <p><strong>Expires:</strong> {product.expiry_date}</p>
                        {product.dynamic_discount > 0 && (
                          <div style={{
                            background: '#28a745',
                            color: 'white',
                            padding: '5px 10px',
                            borderRadius: '15px',
                            display: 'inline-block',
                            fontSize: '12px',
                            margin: '5px 0'
                          }}>
                            {product.dynamic_discount}% OFF
                          </div>
                        )}
                        <p style={{ color: '#28a745', fontWeight: 'bold' }}>
                          Final Price: Rs {(product.price * (1 - product.dynamic_discount / 100)).toFixed(2)}
                        </p>
                      </div>
                      <button
                        onClick={() => addToCart(product)}
                        disabled={product.quantity === 0}
                        style={{
                          width: '100%',
                          padding: '10px',
                          background: product.quantity === 0 ? '#6c757d' : '#007bff',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: product.quantity === 0 ? 'not-allowed' : 'pointer'
                        }}
                      >
                        {product.quantity === 0 ? 'Out of Stock' : 'Add to Cart'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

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
                      <div key={item.id} style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 0',
                        borderBottom: '1px solid #eee'
                      }}>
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
                          <div>Rs {(item.price * item.quantity * (1 - item.dynamic_discount / 100)).toFixed(2)}</div>
                          <button
                            onClick={() => removeFromCart(item.id)}
                            style={{
                              background: '#dc3545',
                              color: 'white',
                              border: 'none',
                              padding: '4px 8px',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '12px',
                              marginTop: '5px'
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                    <div style={{
                      marginTop: '20px',
                      padding: '15px',
                      background: '#f8f9fa',
                      borderRadius: '6px',
                      textAlign: 'center'
                    }}>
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
                          width: '100%',
                          padding: '12px',
                          background: loading ? '#ccc' : '#28a745',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          fontSize: '16px',
                          cursor: loading ? 'not-allowed' : 'pointer'
                        }}
                      >
                        {loading ? 'Processing...' : 'Checkout'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
