import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card, Form, Button, Alert } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { FaSignInAlt, FaUserPlus } from 'react-icons/fa';

const Login = () => {
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const success = await login(formData.username, formData.password);
      if (success) {
        navigate('/');
      }
    } catch (error) {
      setError('Failed to login. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
      <div className="w-100" style={{ maxWidth: '400px' }}>
        <Card className="fade-in">
          <Card.Header className="text-center">
            <h2 className="mb-0">
              <FaSignInAlt className="me-2" />
              Smart Billing System
            </h2>
            <p className="mb-0 mt-2">Sign in to your account</p>
          </Card.Header>
          <Card.Body>
            {error && <Alert variant="danger">{error}</Alert>}
            
            <Form onSubmit={handleSubmit}>
              <Form.Group className="mb-3">
                <Form.Label>Username</Form.Label>
                <Form.Control
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  required
                  placeholder="Enter your username"
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Password</Form.Label>
                <Form.Control
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  placeholder="Enter your password"
                />
              </Form.Group>

              <Button
                type="submit"
                className="w-100"
                disabled={loading}
              >
                {loading ? 'Signing In...' : 'Sign In'}
              </Button>
            </Form>
          </Card.Body>
          
          <Card.Footer className="text-center">
            <p className="mb-0">
              Don't have an account?{' '}
              <Link to="/register" className="text-decoration-none">
                <FaUserPlus className="me-1" />
                Register here
              </Link>
            </p>
          </Card.Footer>
        </Card>

        {/* Demo Credentials */}
        <Card className="mt-3 fade-in">
          <Card.Body className="text-center">
            <h6>Demo Credentials:</h6>
            <div className="row">
              <div className="col-6">
                <small className="text-muted">
                  <strong>Admin:</strong><br />
                  Username: admin<br />
                  Password: admin123
                </small>
              </div>
              <div className="col-6">
                <small className="text-muted">
                  <strong>Public:</strong><br />
                  Username: public<br />
                  Password: public123
                </small>
              </div>
            </div>
          </Card.Body>
        </Card>
      </div>
    </div>
  );
};

export default Login;
