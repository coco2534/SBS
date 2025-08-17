import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Set up axios defaults
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async () => {
    try {
      // Check if token exists
      const token = localStorage.getItem('token');
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      // Validate token format
      if (typeof token !== 'string' || token.trim() === '') {
        console.error('Invalid token format');
        handleLogout();
        return;
      }

      const response = await axios.get('/users/me');
      if (response.data && response.data.username) {
        setUser(response.data);
      } else {
        console.error('Invalid user data received');
        handleLogout();
      }
    } catch (error) {
      console.error('Error fetching user:', error);
      
      // Handle different error scenarios
      if (error.response) {
        if (error.response.status === 401 || error.response.status === 403) {
          toast.error('Session expired. Please login again.');
        } else if (error.response.status >= 500) {
          toast.error('Server error. Please try again later.');
        }
      } else if (error.request) {
        toast.error('Network error. Please check your connection.');
      }
      
      handleLogout();
    } finally {
      setLoading(false);
    }
  };

  // Helper function to handle logout logic
  const handleLogout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  const login = async (username, password) => {
    try {
      // Validate inputs
      if (!username || !password) {
        toast.error('Username and password are required');
        return false;
      }

      const formData = new FormData();
      formData.append('username', username);
      formData.append('password', password);

      const response = await axios.post('/token', formData);
      const { access_token } = response.data;

      if (!access_token) {
        toast.error('Invalid response from server');
        return false;
      }

      localStorage.setItem('token', access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;

      await fetchUser();
      toast.success('Login successful!');
      return true;
    } catch (error) {
      console.error('Login error:', error);
      
      // Handle different error scenarios
      if (error.response) {
        // Server responded with an error status
        if (error.response.status === 401) {
          toast.error('Invalid username or password');
        } else if (error.response.status === 422) {
          toast.error('Validation error: ' + (error.response.data.detail || 'Please check your credentials'));
        } else if (error.response.status === 500) {
          toast.error('Server error. Please try again later.');
        } else {
          toast.error(error.response.data.detail || 'Login failed');
        }
      } else if (error.request) {
        // Request was made but no response received
        toast.error('No response from server. Please check your connection.');
      } else {
        // Error in setting up the request
        toast.error('Error preparing your request. Please try again.');
      }
      return false;
    }
  };

  const register = async (userData) => {
    try {
      // Validate required fields
      if (!userData.username || !userData.password || !userData.email) {
        toast.error('Username, password, and email are required');
        return false;
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(userData.email)) {
        toast.error('Please enter a valid email address');
        return false;
      }

      // Validate password strength
      if (userData.password.length < 6) {
        toast.error('Password must be at least 6 characters long');
        return false;
      }

      const response = await axios.post('/register', userData);
      toast.success('Registration successful! Please login.');
      return true;
    } catch (error) {
      console.error('Registration error:', error);
      
      // Handle different error scenarios
      if (error.response) {
        // Server responded with an error status
        if (error.response.status === 400) {
          if (error.response.data.detail?.includes('username')) {
            toast.error('Username already exists');
          } else if (error.response.data.detail?.includes('email')) {
            toast.error('Email already registered');
          } else {
            toast.error(error.response.data.detail || 'Invalid registration data');
          }
        } else if (error.response.status === 422) {
          toast.error('Validation error: ' + (error.response.data.detail || 'Please check your information'));
        } else if (error.response.status === 500) {
          toast.error('Server error. Please try again later.');
        } else {
          toast.error(error.response.data.detail || 'Registration failed');
        }
      } else if (error.request) {
        // Request was made but no response received
        toast.error('No response from server. Please check your connection.');
      } else {
        // Error in setting up the request
        toast.error('Error preparing your request. Please try again.');
      }
      return false;
    }
  };

  const logout = () => {
    handleLogout();
    toast.success('Logged out successfully');
  };

  const value = {
    user,
    loading,
    login,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
