import React, { useState, useEffect } from 'react';
import { Card, Table, Badge, Row, Col, Modal, Button } from 'react-bootstrap';
import axios from 'axios';
import { toast } from 'react-toastify';
import { FaShoppingCart, FaEye, FaDollarSign } from 'react-icons/fa';

const Sales = () => {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSale, setSelectedSale] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchSales();
  }, []);

  const fetchSales = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/sales');
      setSales(response.data);
    } catch (error) {
      console.error('Error fetching sales:', error);
      toast.error('Failed to load sales data');
    } finally {
      setLoading(false);
    }
  };

  const handleViewSale = async (saleId) => {
    try {
      const response = await axios.get(`/sales/${saleId}`);
      setSelectedSale(response.data);
      setShowModal(true);
    } catch (error) {
      console.error('Error fetching sale details:', error);
      toast.error('Failed to load sale details');
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedSale(null);
  };

  const calculateTotalRevenue = () => {
    return sales.reduce((total, sale) => total + sale.total_amount, 0);
  };

  const calculateTotalSavings = () => {
    return sales.reduce((total, sale) => total + sale.total_savings, 0);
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
      <h1 className="mb-4 text-white">
        <FaShoppingCart className="me-2" />
        Sales History
      </h1>

      {/* Sales Summary */}
      <Row className="mb-4">
        <Col md={4}>
          <div className="stats-card">
            <FaShoppingCart className="text-primary mb-2" size={30} />
            <div className="stats-number">{sales.length}</div>
            <div className="stats-label">Total Sales</div>
          </div>
        </Col>
        <Col md={4}>
          <div className="stats-card">
            <FaDollarSign className="text-success mb-2" size={30} />
            <div className="stats-number">₹{calculateTotalRevenue().toFixed(2)}</div>
            <div className="stats-label">Total Revenue</div>
          </div>
        </Col>
        <Col md={4}>
          <div className="stats-card">
            <FaDollarSign className="text-warning mb-2" size={30} />
            <div className="stats-number">₹{calculateTotalSavings().toFixed(2)}</div>
            <div className="stats-label">Total Savings</div>
          </div>
        </Col>
      </Row>

      <Card>
        <Card.Header>
          <h5 className="mb-0">Sales Records</h5>
        </Card.Header>
        <Card.Body>
          {sales.length === 0 ? (
            <p className="text-muted text-center">No sales recorded yet</p>
          ) : (
            <Table responsive>
              <thead>
                <tr>
                  <th>Sale ID</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total Amount</th>
                  <th>Savings</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((sale) => (
                  <tr key={sale.id}>
                    <td>#{sale.id}</td>
                    <td>{sale.customer_name}</td>
                    <td>
                      <Badge bg="info">
                        {sale.items?.length || 0} items
                      </Badge>
                    </td>
                    <td>
                      <strong>₹{sale.total_amount.toFixed(2)}</strong>
                    </td>
                    <td>
                      {sale.total_savings > 0 && (
                        <Badge bg="success">
                          ₹{sale.total_savings.toFixed(2)}
                        </Badge>
                      )}
                    </td>
                    <td>{new Date(sale.sale_date).toLocaleString()}</td>
                    <td>
                      <Button
                        variant="outline-primary"
                        size="sm"
                        onClick={() => handleViewSale(sale.id)}
                      >
                        <FaEye className="me-1" />
                        View Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      {/* Sale Details Modal */}
      <Modal show={showModal} onHide={handleCloseModal} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Sale Details - #{selectedSale?.id}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedSale && (
            <div>
              <Row className="mb-3">
                <Col md={6}>
                  <strong>Customer:</strong> {selectedSale.customer_name}
                </Col>
                <Col md={6}>
                  <strong>Date:</strong> {new Date(selectedSale.sale_date).toLocaleString()}
                </Col>
              </Row>
              
              <Table responsive>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Quantity</th>
                    <th>Unit Price</th>
                    <th>Discount</th>
                    <th>Final Price</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedSale.items?.map((item, index) => (
                    <tr key={index}>
                      <td>{item.product_name}</td>
                      <td>{item.quantity}</td>
                      <td>₹{item.unit_price.toFixed(2)}</td>
                      <td>
                        {item.discount_percentage > 0 && (
                          <Badge bg="success">
                            {item.discount_percentage.toFixed(1)}%
                          </Badge>
                        )}
                      </td>
                      <td>₹{item.final_price.toFixed(2)}</td>
                      <td>₹{(item.final_price * item.quantity).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              
              <div className="text-end mt-3">
                <h5>
                  <strong>Total Amount: ₹{selectedSale.total_amount.toFixed(2)}</strong>
                </h5>
                {selectedSale.total_savings > 0 && (
                  <h6 className="text-success">
                    Total Savings: ₹{selectedSale.total_savings.toFixed(2)}
                  </h6>
                )}
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default Sales;
