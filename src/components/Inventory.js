import React, { useState, useEffect } from 'react';
import { Card, Button, Table, Modal, Form, Badge, Row, Col } from 'react-bootstrap';
import axios from 'axios';
import { toast } from 'react-toastify';
import { FaPlus, FaEdit, FaTrash, FaBoxes } from 'react-icons/fa';

const Inventory = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    quantity: '',
    price: '',
    manufacturing_date: '',
    days_to_expiry: '',
    perishability: ''
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/products');
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const handleShowModal = (product = null) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.name,
        quantity: product.quantity.toString(),
        price: product.price.toString(),
        manufacturing_date: new Date(product.manufacturing_date).toISOString().split('T')[0],
        days_to_expiry: product.days_to_expiry.toString(),
        perishability: product.perishability.toString()
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: '',
        quantity: '',
        price: '',
        manufacturing_date: '',
        days_to_expiry: '',
        perishability: ''
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingProduct(null);
    setFormData({
      name: '',
      quantity: '',
      price: '',
      manufacturing_date: '',
      days_to_expiry: '',
      perishability: ''
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const productData = {
        name: formData.name,
        quantity: parseInt(formData.quantity),
        price: parseFloat(formData.price),
        manufacturing_date: new Date(formData.manufacturing_date).toISOString(),
        days_to_expiry: parseInt(formData.days_to_expiry),
        perishability: parseInt(formData.perishability)
      };

      if (editingProduct) {
        await axios.put(`/products/${editingProduct.id}`, productData);
        toast.success('Product updated successfully');
      } else {
        await axios.post('/products', productData);
        toast.success('Product added successfully');
      }

      handleCloseModal();
      fetchProducts();
    } catch (error) {
      console.error('Error saving product:', error);
      toast.error(error.response?.data?.detail || 'Failed to save product');
    }
  };

  const handleDelete = async (productId) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await axios.delete(`/products/${productId}`);
        toast.success('Product deleted successfully');
        fetchProducts();
      } catch (error) {
        console.error('Error deleting product:', error);
        toast.error('Failed to delete product');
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
            <FaBoxes className="me-2" />
            Inventory Management
          </h1>
        </Col>
        <Col xs="auto">
          <Button variant="success" onClick={() => handleShowModal()}>
            <FaPlus className="me-2" />
            Add Product
          </Button>
        </Col>
      </Row>

      <Card>
        <Card.Header>
          <h5 className="mb-0">Product Inventory</h5>
        </Card.Header>
        <Card.Body>
          {products.length === 0 ? (
            <p className="text-muted text-center">No products in inventory</p>
          ) : (
            <Table responsive>
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>Stock</th>
                  <th>Price</th>
                  <th>Discount</th>
                  <th>Expiry Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const expiryStatus = getExpiryStatus(product.expiry_date);
                  return (
                    <tr key={product.id}>
                      <td>{product.name}</td>
                      <td>
                        <Badge 
                          bg={product.quantity === 0 ? 'danger' : product.quantity <= 10 ? 'warning' : 'success'}
                        >
                          {product.quantity}
                        </Badge>
                      </td>
                      <td>₹{product.price.toFixed(2)}</td>
                      <td>
                        {product.dynamic_discount > 0 && (
                          <Badge bg="success">
                            {product.dynamic_discount.toFixed(1)}% OFF
                          </Badge>
                        )}
                      </td>
                      <td>{new Date(product.expiry_date).toLocaleDateString()}</td>
                      <td>
                        <Badge bg={expiryStatus.variant}>
                          {expiryStatus.status}
                        </Badge>
                      </td>
                      <td>
                        <Button
                          variant="outline-primary"
                          size="sm"
                          className="me-2"
                          onClick={() => handleShowModal(product)}
                        >
                          <FaEdit />
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => handleDelete(product.id)}
                        >
                          <FaTrash />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      {/* Add/Edit Product Modal */}
      <Modal show={showModal} onHide={handleCloseModal} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>
            {editingProduct ? 'Edit Product' : 'Add New Product'}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Product Name</Form.Label>
                  <Form.Control
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    required
                    disabled={!!editingProduct}
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Quantity</Form.Label>
                  <Form.Control
                    type="number"
                    name="quantity"
                    value={formData.quantity}
                    onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                    required
                    min="0"
                  />
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Price (₹)</Form.Label>
                  <Form.Control
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={(e) => setFormData({...formData, price: e.target.value})}
                    required
                    min="0"
                    step="0.01"
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Manufacturing Date</Form.Label>
                  <Form.Control
                    type="date"
                    name="manufacturing_date"
                    value={formData.manufacturing_date}
                    onChange={(e) => setFormData({...formData, manufacturing_date: e.target.value})}
                    required
                  />
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Days to Expiry</Form.Label>
                  <Form.Control
                    type="number"
                    name="days_to_expiry"
                    value={formData.days_to_expiry}
                    onChange={(e) => setFormData({...formData, days_to_expiry: e.target.value})}
                    required
                    min="1"
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Perishability (1-10)</Form.Label>
                  <Form.Control
                    type="number"
                    name="perishability"
                    value={formData.perishability}
                    onChange={(e) => setFormData({...formData, perishability: e.target.value})}
                    required
                    min="1"
                    max="10"
                  />
                  <Form.Text className="text-muted">
                    1 = Low perishability, 10 = High perishability
                  </Form.Text>
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={handleCloseModal}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {editingProduct ? 'Update Product' : 'Add Product'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default Inventory;
