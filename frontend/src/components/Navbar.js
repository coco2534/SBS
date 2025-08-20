import React from 'react';
import { Navbar, Nav, Container, Button } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FaShoppingCart, FaBoxes, FaChartLine, FaSignOutAlt, FaUser } from 'react-icons/fa';

const NavigationBar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <Navbar bg="dark" variant="dark" expand="lg" className="mb-4">
      <Container>
        <Navbar.Brand as={Link} to="/">
          <FaShoppingCart className="me-2" />
          Smart Billing System
        </Navbar.Brand>
        
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="me-auto">
            {user?.role === 'admin' && (
              <>
                <Nav.Link as={Link} to="/">
                  <FaChartLine className="me-1" />
                  Dashboard
                </Nav.Link>
                <Nav.Link as={Link} to="/inventory">
                  <FaBoxes className="me-1" />
                  Inventory
                </Nav.Link>
                <Nav.Link as={Link} to="/sales">
                  <FaShoppingCart className="me-1" />
                  Sales
                </Nav.Link>
              </>
            )}
            <Nav.Link as={Link} to="/shopping">
              <FaShoppingCart className="me-1" />
              Shopping
            </Nav.Link>
          </Nav>
          
          <Nav className="ms-auto">
            <Nav.Item className="d-flex align-items-center me-3">
              <FaUser className="me-1" />
              <span className="text-light">
                {user?.username} ({user?.role})
              </span>
            </Nav.Item>
            <Button 
              variant="outline-light" 
              onClick={handleLogout}
              size="sm"
            >
              <FaSignOutAlt className="me-1" />
              Logout
            </Button>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default NavigationBar;
