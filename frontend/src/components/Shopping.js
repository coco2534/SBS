import React, { useState, useEffect } from 'react';
import { Card, Button, Row, Col, Modal, Form, Badge, Alert } from 'react-bootstrap';
import axios from 'axios';
import { toast } from 'react-toastify';
import { FaShoppingCart, FaPlus, FaMinus, FaTrash, FaCreditCard } from 'react-icons/fa';

const Shopping = () => {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [customerName, setCustomerName] = useState('');

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/products');
      setProducts(response.data.filter(product => product.quantity > 0));
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (product) => {
    const existingItem = cart.find(item => item.product_id === product.id);
    
    if (existingItem) {
      if (existingItem.quantity < product.quantity) {
        setCart(cart.map(item => 
          item.product_id === product.id 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        ));
        toast.success(`Added another ${product.name} to cart`);
      } else {
        toast.warning('Maximum available quantity already in cart');
      }
    } else {
      setCart([...cart, {
        product_id: product.id,
        quantity: 1
      }]);
      toast.success(`Added ${product.name} to cart`);
    }
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.product_id !== productId));
    toast.success('Item removed from cart');
  };

  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }
    
    const product = products.find(p => p.id === productId);
    if (newQuantity > product.quantity) {
      toast.warning('Cannot exceed available stock');
      return;
    }
    
    setCart(cart.map(item => 
      item.product_id === productId 
        ? { ...item, quantity: newQuantity }
        : item
    ));
  };

  const calculateCartTotal = () => {
    let total = 0;
    cart.forEach(item => {
      const product = products.find(p => p.id === item.product_id);
      if (product) {
        const finalPrice = product.price * (1 - product.dynamic_discount / 100);
        total += finalPrice * item.quantity;
      }
    });
    return total;
  };

  const handleCheckout = async () => {
    // Validate customer name
    if (!customerName.trim()) {
      toast.error('Please enter your name');
      return;
    }
    
    // Validate cart is not empty
    if (cart.length === 0) {
      toast.error('Your cart is empty');
      return;
    }
    
    // Validate all items in cart are still available
    const unavailableItems = [];
    for (const item of cart) {
      const product = products.find(p => p.id === item.product_id);
      if (!product || product.quantity < item.quantity) {
        unavailableItems.push(product ? product.name : `Product ID: ${item.product_id}`);
      }
    }
    
    if (unavailableItems.length > 0) {
      toast.error(`Some items are no longer available: ${unavailableItems.join(', ')}`);
      fetchProducts(); // Refresh products to update stock
      return;
    }

    try {
      const saleData = {
        customer_name: customerName,
        items: cart
      };

      const response = await axios.post('/sales', saleData);
      toast.success('Purchase completed successfully!');
      setCart([]);
      setCustomerName('');
      setShowCheckout(false);
      fetchProducts(); // Refresh products to update stock
      
      // Show receipt details
      if (response.data) {
        toast.info(`Receipt #${response.data.id} - Total: ₹${response.data.total_amount.toFixed(2)} - Saved: ₹${response.data.total_savings.toFixed(2)}`);
      }
    } catch (error) {
      console.error('Error processing sale:', error);
      
      // Handle different error scenarios
      if (error.response) {
        // Server responded with an error status
        if (error.response.status === 400) {
          toast.error(error.response.data.detail || 'Invalid data in your order');
        } else if (error.response.status === 401 || error.response.status === 403) {
          toast.error('Authentication error. Please log in again.');
        } else if (error.response.status === 422) {
          toast.error('Validation error: ' + (error.response.data.detail || 'Please check your order details'));
        } else if (error.response.status === 500) {
          toast.error('Server error. Please try again later.');
        } else {
          toast.error(error.response.data.detail || 'Failed to process purchase');
        }
      } else if (error.request) {
        // Request was made but no response received
        toast.error('No response from server. Please check your connection.');
      } else {
        // Error in setting up the request
        toast.error('Error preparing your order. Please try again.');
      }
    }
  };

  const getExpiryStatus = (expiryDate) => {
    const daysUntilExpiry = Math.ceil((new Date(expiryDate) - new Date()) / (1000 * 60 * 60 * 24));
    
    if (daysUntilExpiry <= 0) return { status: 'Expired', variant: 'danger' };
    if (daysUntilExpiry <= 3) return { status: 'Expiring Soon', variant: 'warning' };
    if (daysUntilExpiry <= 7) return { status: 'Expiring This Week', variant: 'info' };
    return { status: 'Safe', variant: 'success' };
  };

  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <Row className="mb-4">
        <Col>
          <h1 className="text-white">
            <FaShoppingCart className="me-2" />
            Shopping Portal
          </h1>
        </Col>
        <Col xs="auto">
          <Button 
            variant="primary" 
            onClick={() => setShowCart(true)}
            disabled={cart.length === 0}
          >
            <FaShoppingCart className="me-2" />
            Cart ({cart.length})
          </Button>
        </Col>
      </Row>

      {products.length === 0 ? (
        <Alert variant="info" className="text-center">
          No products available for purchase at the moment.
        </Alert>
      ) : (
        <Row>
          {products.map((product) => {
            const expiryStatus = getExpiryStatus(product.expiry_date);
            const finalPrice = product.price * (1 - product.dynamic_discount / 100);
            const cartItem = cart.find(item => item.product_id === product.id);
            
            return (
              <Col lg={4} md={6} className="mb-4" key={product.id}>
                <div className="product-card">
                  <div className="product-name">{product.name}</div>
                  
                  <div className="mb-2">
                    <span className="product-price">₹{product.price.toFixed(2)}</span>
                    {product.dynamic_discount > 0 && (
                      <>
                        <span className="text-muted mx-2">→</span>
                        <span className="product-discount">₹{finalPrice.toFixed(2)}</span>
                        <Badge bg="success" className="ms-2">
                          {product.dynamic_discount.toFixed(1)}% OFF
                        </Badge>
                      </>
                    )}
                  </div>
                  
                  <div className="product-stock mb-2">
                    Stock: {product.quantity} units
                  </div>
                  
                  <div className="mb-2">
                    <Badge bg={expiryStatus.variant}>
                      {expiryStatus.status}
                    </Badge>
                    <span className="text-muted ms-2">
                      Expires: {new Date(product.expiry_date).toLocaleDateString()}
                    </span>
                  </div>
                  
                  <div className="perishability-indicator mb-3">
                    {[...Array(10)].map((_, i) => (
                      <div
                        key={i}
                        className={`perishability-dot ${i < product.perishability ? '' : 'empty'}`}
                      />
                    ))}
                    <span className="ms-2 text-muted small">
                      Perishability: {product.perishability}/10
                    </span>
                  </div>
                  
                  {cartItem ? (
                    <div className="d-flex align-items-center">
                      <Button
                        variant="outline-secondary"
                        size="sm"
                        onClick={() => updateQuantity(product.id, cartItem.quantity - 1)}
                      >
                        <FaMinus />
                      </Button>
                      <span className="mx-3">{cartItem.quantity}</span>
                      <Button
                        variant="outline-secondary"
                        size="sm"
                        onClick={() => updateQuantity(product.id, cartItem.quantity + 1)}
                        disabled={cartItem.quantity >= product.quantity}
                      >
                        <FaPlus />
                      </Button>
                      <Button
                        variant="outline-danger"
                        size="sm"
                        className="ms-2"
                        onClick={() => removeFromCart(product.id)}
                      >
                        <FaTrash />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="primary"
                      onClick={() => addToCart(product)}
                      disabled={product.quantity === 0}
                      className="w-100"
                    >
                      <FaPlus className="me-2" />
                      Add to Cart
                    </Button>
                  )}
                </div>
              </Col>
            );
          })}
        </Row>
      )}

      {/* Cart Modal */}
      <Modal show={showCart} onHide={() => setShowCart(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Shopping Cart</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {cart.length === 0 ? (
            <p className="text-muted text-center">Your cart is empty</p>
          ) : (
            <div>
              {cart.map(item => {
                const product = products.find(p => p.id === item.product_id);
                if (!product) return null;
                
                const finalPrice = product.price * (1 - product.dynamic_discount / 100);
                const subtotal = finalPrice * item.quantity;
                
                return (
                  <div key={item.product_id} className="cart-item">
                    <Row className="align-items-center">
                      <Col md={4}>
                        <strong>{product.name}</strong>
                      </Col>
                      <Col md={2}>
                        <div className="d-flex align-items-center">
                          <Button
                            variant="outline-secondary"
                            size="sm"
                            onClick={() => updateQuantity(product.id, item.quantity - 1)}
                          >
                            <FaMinus />
                          </Button>
                          <span className="mx-2">{item.quantity}</span>
                          <Button
                            variant="outline-secondary"
                            size="sm"
                            onClick={() => updateQuantity(product.id, item.quantity + 1)}
                            disabled={item.quantity >= product.quantity}
                          >
                            <FaPlus />
                          </Button>
                        </div>
                      </Col>
                      <Col md={2}>
                        ₹{finalPrice.toFixed(2)}
                      </Col>
                      <Col md={2}>
                        <strong>₹{subtotal.toFixed(2)}</strong>
                      </Col>
                      <Col md={2}>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => removeFromCart(product.id)}
                        >
                          <FaTrash />
                        </Button>
                      </Col>
                    </Row>
                  </div>
                );
              })}
              
              <div className="cart-total mt-3">
                <h4>Total: ₹{calculateCartTotal().toFixed(2)}</h4>
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowCart(false)}>
            Continue Shopping
          </Button>
          {cart.length > 0 && (
            <Button variant="success" onClick={() => {
              setShowCart(false);
              setShowCheckout(true);
            }}>
              <FaCreditCard className="me-2" />
              Proceed to Checkout
            </Button>
          )}
        </Modal.Footer>
      </Modal>

      {/* Checkout Modal */}
      <Modal show={showCheckout} onHide={() => setShowCheckout(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Checkout</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Customer Name</Form.Label>
              <Form.Control
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter your name"
                required
              />
            </Form.Group>
            
            <div className="cart-total">
              <h5>Order Total: ₹{calculateCartTotal().toFixed(2)}</h5>
            </div>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowCheckout(false)}>
            Cancel
          </Button>
          <Button variant="success" onClick={handleCheckout}>
            <FaCreditCard className="me-2" />
            Complete Purchase
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default Shopping;
