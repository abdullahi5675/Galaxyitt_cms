import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';

// Services
import api from './services/api';

// Components
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import ServiceRequests from './pages/ServiceRequests';
import Customers from './pages/admin/Customers';
import Services from './pages/admin/Services';

import Reports from './pages/admin/Reports';
import Profile from './pages/Profile';
import NetworkDashboard from './pages/departments/NetworkDashboard';
import SoftwareDashboard from './pages/departments/SoftwareDashboard';
import DepartmentRequests from './pages/departments/DepartmentRequests';
import AdminDashboard from './pages/admin/AdminDashboard';
import CustomerDashboard from './pages/customer/CustomerDashboard';
import StaffDashboard from './pages/staff/StaffDashboard';
import StaffManagement from './pages/admin/StaffManagement';
import AdminManagement from './pages/admin/AdminManagement';
import StaffAssignments from './pages/staff/StaffAssignments';
import TicketList from './pages/tickets/TicketList';
import TicketDetail from './pages/tickets/TicketDetail';
import Register from './pages/Register';
import Landing from './pages/Landing';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
    background: {
      default: '#f5f5f5',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
  },
});

const App = () => {
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);
  const [userRole, setUserRole] = React.useState('');
  const [userEmail, setUserEmail] = React.useState('');
  const [userDeptId, setUserDeptId] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  // Check authentication on mount
  React.useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token');

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        // Verify token by fetching profile
        const response = await api.get('/users/profile');
        if (response.data && response.data.user) {
          const { role, email, department_id } = response.data.user;
          setIsAuthenticated(true);
          setUserRole(role);
          setUserEmail(email);
          setUserDeptId(department_id);
          // Sync localStorage
          localStorage.setItem('userRole', role);
          localStorage.setItem('userEmail', email);
        } else {
          throw new Error('Invalid user data');
        }
      } catch (error) {
        console.error('Auth verification failed:', error);
        // Clear invalid session
        localStorage.removeItem('token');
        localStorage.removeItem('userRole');
        localStorage.removeItem('userEmail');
        setIsAuthenticated(false);
        setUserRole('');
        setUserEmail('');
        setUserDeptId(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const handleLogin = (token, role, email, department_id) => {
    localStorage.setItem('token', token);
    localStorage.setItem('userRole', role);
    localStorage.setItem('userEmail', email);
    setIsAuthenticated(true);
    setUserRole(role);
    setUserEmail(email);
    setUserDeptId(department_id);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userEmail');
    setIsAuthenticated(false);
    setUserRole('');
    setUserEmail('');
    setUserDeptId(null);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', bgcolor: 'background.default' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Box sx={{ display: 'flex' }}>
          {isAuthenticated && <Sidebar userRole={userRole} onLogout={handleLogout} />}
          <Box component="main" sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
            {isAuthenticated && <Header title="Galaxy ITT Portal" userRole={userRole} />}
            <Box sx={{ p: 3, flexGrow: 1, overflow: 'auto' }}>
              <Routes>
                <Route path="/" element={
                  isAuthenticated ? <Navigate to="/dashboard" /> : <Landing />
                } />

                <Route path="/login" element={
                  isAuthenticated ? <Navigate to="/dashboard" /> : <Login onLogin={handleLogin} />
                } />

                <Route path="/register" element={
                  isAuthenticated ? <Navigate to="/dashboard" /> : <Register />
                } />

                <Route path="/forgot-password" element={
                  isAuthenticated ? <Navigate to="/dashboard" /> : <ForgotPassword />
                } />

                <Route path="/reset-password" element={
                  isAuthenticated ? <Navigate to="/dashboard" /> : <ResetPassword />
                } />

                <Route path="/dashboard" element={
                  isAuthenticated ? <Navigate to={
                    userRole === 'Admin' ? '/admin' :
                      userRole === 'Customer' ? '/customer/dashboard' :
                        userRole === 'Staff/Engineer' ? '/staff/dashboard' :
                          userRole === 'Department Head' ? (
                            userDeptId === 1 ? '/department/network' :
                              userDeptId === 2 ? '/department/software' :
                                '/department/requests' // Fallback to requests if unknown dept
                          ) :
                            '/login'
                  } /> : <Navigate to="/login" />
                } />

                <Route path="/customer/dashboard" element={
                  isAuthenticated && userRole === 'Customer'
                    ? <CustomerDashboard />
                    : <Navigate to="/dashboard" />
                } />

                <Route path="/staff/dashboard" element={
                  isAuthenticated && userRole === 'Staff/Engineer'
                    ? <StaffDashboard />
                    : <Navigate to="/dashboard" />
                } />

                <Route path="/service-requests" element={
                  isAuthenticated ? <ServiceRequests userRole={userRole} /> : <Navigate to="/login" />
                } />

                <Route path="/customers" element={
                  isAuthenticated ? <Customers userRole={userRole} /> : <Navigate to="/login" />
                } />

                <Route path="/services" element={
                  isAuthenticated ? <Services userRole={userRole} /> : <Navigate to="/login" />
                } />

                <Route path="/staff/tasks" element={
                  isAuthenticated ? <StaffAssignments /> : <Navigate to="/login" />
                } />



                <Route path="/reports" element={
                  isAuthenticated ? <Reports userRole={userRole} /> : <Navigate to="/login" />
                } />

                <Route path="/profile" element={
                  isAuthenticated ? <Profile userRole={userRole} userEmail={userEmail} /> : <Navigate to="/login" />
                } />

                {/* Department Dashboards */}
                <Route path="/department/network" element={
                  isAuthenticated && (userRole === 'Department Head' || userRole === 'Staff/Engineer' || userRole === 'Admin')
                    ? <NetworkDashboard />
                    : <Navigate to="/login" />
                } />

                <Route path="/department/software" element={
                  isAuthenticated && (userRole === 'Department Head' || userRole === 'Staff/Engineer' || userRole === 'Admin')
                    ? <SoftwareDashboard />
                    : <Navigate to="/login" />
                } />

                <Route path="/department/requests" element={
                  isAuthenticated && (userRole === 'Department Head' || userRole === 'Admin')
                    ? <DepartmentRequests />
                    : <Navigate to="/login" />
                } />

                {/* Admin Dashboard */}
                <Route path="/admin" element={
                  isAuthenticated && userRole === 'Admin'
                    ? <AdminDashboard />
                    : <Navigate to="/login" />
                } />

                {/* Staff Management */}
                <Route path="/staff-management" element={
                  isAuthenticated && (userRole === 'Department Head' || userRole === 'Finance/Admin')
                    ? <StaffManagement userRole={userRole} userEmail={userEmail} />
                    : <Navigate to="/login" />
                } />

                {/* Admin Management */}
                <Route path="/admin-management" element={
                  isAuthenticated && userRole === 'Admin'
                    ? <AdminManagement userRole={userRole} userEmail={userEmail} />
                    : <Navigate to="/login" />
                } />

                {/* Tickets */}
                <Route path="/tickets" element={
                  isAuthenticated ? <TicketList /> : <Navigate to="/login" />
                } />
                <Route path="/tickets/:id" element={
                  isAuthenticated ? <TicketDetail /> : <Navigate to="/login" />
                } />
              </Routes>
            </Box>
          </Box>
        </Box>
      </Router>
    </ThemeProvider>
  );
};

export default App;
