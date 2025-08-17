import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Table, Badge } from 'react-bootstrap';
import axios from 'axios';
import { toast } from 'react-toastify';
import { 
  FaBoxes, 
  FaShoppingCart, 
  FaDollarSign, 
  FaExclamationTriangle,
  FaClock,
  FaChartLine
} from 'react-icons/fa';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [recentSales, setRecentSales] = useState([]);
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch dashboard stats
      const statsResponse = await axios.get('/dashboard/stats');
      setStats(statsResponse.data);
      
      // Fetch recent sales
      const salesResponse = await axios.get('/sales?limit=5');
      setRecentSales(salesResponse.data);
      
      // Fetch low stock products
      const productsResponse = await axios.get('/products');
      const lowStock = productsResponse.data.filter(product => product.quantity <= 10);
      setLowStockProducts(lowStock);
      
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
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
      <h1 className="mb-4 text-white">
        <FaChartLine className="me-2" />
        Dashboard
      </h1>

      {/* Statistics Cards */}
      <Row className="mb-4">
        <Col md={3} sm={6} className="mb-3">
          <div className="stats-card">
            <FaBoxes className="text-primary mb-2" size={30} />
            <div className="stats-number">{stats?.total_products || 0}</div>
            <div className="stats-label">Total Products</div>
          </div>
        </Col>
        <Col md={3} sm={6} className="mb-3">
          <div className="stats-card">
            <FaShoppingCart className="text-success mb-2" size={30} />
            <div className="stats-number">{stats?.total_sales || 0}</div>
            <div className="stats-label">Total Sales</div>
          </div>
        </Col>
        <Col md={3} sm={6} className="mb-3">
          <div className="stats-card">
            <FaDollarSign className="text-warning mb-2" size={30} />
            <div className="stats-number">₹{stats?.total_revenue?.toFixed(2) || '0.00'}</div>
            <div className="stats-label">Total Revenue</div>
          </div>
        </Col>
        <Col md={3} sm={6} className="mb-3">
          <div className="stats-card">
            <FaExclamationTriangle className="text-danger mb-2" size={30} />
            <div className="stats-number">{stats?.low_stock_products || 0}</div>
            <div className="stats-label">Low Stock Items</div>
          </div>
        </Col>
      </Row>

      <Row>
        {/* Recent Sales */}
        <Col lg={6} className="mb-4">
          <Card>
            <Card.Header>
              <h5 className="mb-0">
                <FaShoppingCart className="me-2" />
                Recent Sales
              </h5>
            </Card.Header>
            <Card.Body>
              {recentSales.length === 0 ? (
                <p className="text-muted text-center">No sales recorded yet</p>
              ) : (
                <Table responsive>
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Amount</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentSales.map((sale) => (
                      <tr key={sale.id}>
                        <td>{sale.customer_name}</td>
                        <td>₹{sale.total_amount.toFixed(2)}</td>
                        <td>{new Date(sale.sale_date).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Col>

        {/* Low Stock Products */}
        <Col lg={6} className="mb-4">
          <Card>
            <Card.Header>
              <h5 className="mb-0">
                <FaExclamationTriangle className="me-2" />
                Low Stock Products
              </h5>
            </Card.Header>
            <Card.Body>
              {lowStockProducts.length === 0 ? (
                <p className="text-muted text-center">All products have sufficient stock</p>
              ) : (
                <Table responsive>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Stock</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lowStockProducts.map((product) => (
                      <tr key={product.id}>
                        <td>{product.name}</td>
                        <td>
                          <Badge 
                            bg={product.quantity === 0 ? 'danger' : 'warning'}
                          >
                            {product.quantity}
                          </Badge>
                        </td>
                        <td>
                          {(() => {
                            const expiryStatus = getExpiryStatus(product.expiry_date);
                            return (
                              <Badge bg={expiryStatus.variant}>
                                {expiryStatus.status}
                              </Badge>
                            );
                          })()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Expiring Products */}
      <Row>
        <Col lg={12}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">
                <FaClock className="me-2" />
                Products Expiring Soon
              </h5>
            </Card.Header>
            <Card.Body>
              {lowStockProducts.filter(p => {
                const daysUntilExpiry = Math.ceil((new Date(p.expiry_date) - new Date()) / (1000 * 60 * 60 * 24));
                return daysUntilExpiry <= 7 && p.quantity > 0;
              }).length === 0 ? (
                <p className="text-muted text-center">No products expiring soon</p>
              ) : (
                <Table responsive>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Stock</th>
                      <th>Expiry Date</th>
                      <th>Days Left</th>
                      <th>Current Discount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lowStockProducts
                      .filter(p => {
                        const daysUntilExpiry = Math.ceil((new Date(p.expiry_date) - new Date()) / (1000 * 60 * 60 * 24));
                        return daysUntilExpiry <= 7 && p.quantity > 0;
                      })
                      .map((product) => {
                        const daysUntilExpiry = Math.ceil((new Date(product.expiry_date) - new Date()) / (1000 * 60 * 60 * 24));
                        return (
                          <tr key={product.id}>
                            <td>{product.name}</td>
                            <td>{product.quantity}</td>
                            <td>{new Date(product.expiry_date).toLocaleDateString()}</td>
                            <td>
                              <Badge bg={daysUntilExpiry <= 0 ? 'danger' : daysUntilExpiry <= 3 ? 'warning' : 'info'}>
                                {daysUntilExpiry <= 0 ? 'Expired' : `${daysUntilExpiry} days`}
                              </Badge>
                            </td>
                            <td>
                              <Badge bg="success">
                                {product.dynamic_discount.toFixed(1)}% OFF
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
