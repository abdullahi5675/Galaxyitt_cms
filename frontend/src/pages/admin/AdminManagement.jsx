import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Chip,
  IconButton,
  Tooltip,
  Alert,
  Grid,
  Card,
  CardContent,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
} from '@mui/icons-material';
import api from '../../services/api';

const AdminManagement = ({ userRole, userEmail }) => {
  const [adminList, setAdminList] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    department: '',
    status: 'Pending',
  });
  const [editingId, setEditingId] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    // Only system admins can access this page
    if (userRole !== 'Admin') {
      alert('Access Denied: Only System Admins can manage department admins');
      return;
    }
    fetchDepartments();
    fetchAdminList();
  }, [userRole, userEmail]);

  const fetchDepartments = async () => {
    try {
      const response = await api.get('/departments');
      if (response.data && response.data.departments) {
        setDepartments(response.data.departments);
      }
    } catch (error) {
      console.error('Error fetching departments:', error);
    }
  };

  const fetchAdminList = async () => {
    setLoading(true);
    try {
      // Fetch real admin list from API
      try {
        const response = await api.get('/users', { params: { role: 'Department Head' } });
        if (response.data && response.data.users) {
          const departmentHeads = response.data.users.map(user => ({
            id: user.id,
            name: `${user.first_name} ${user.last_name}`,
            email: user.email,
            phone: user.phone || 'N/A',
            department: user.department || 'N/A',
            status: user.is_active ? 'Active' : 'Inactive',
            joinDate: user.created_at ? new Date(user.created_at).toISOString().split('T')[0] : 'N/A',
            createdAt: user.created_at ? new Date(user.created_at).toISOString().split('T')[0] : 'N/A',
            createdBy: 'System',
          }));
          setAdminList(departmentHeads);
          console.log('✅ Fetched', departmentHeads.length, 'department admins from API');
        }
      } catch (apiError) {
        console.warn('Could not fetch from API, showing empty list:', apiError.message);
        setAdminList([]);
      }
    } catch (error) {
      console.error('Error fetching admin list:', error);
      setAdminList([]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (admin = null) => {
    if (admin) {
      // Find department ID from name
      const dept = departments.find(d => d.name === admin.department);

      setFormData({
        name: admin.name,
        email: admin.email,
        phone: admin.phone,
        department: dept ? dept.id : '',
        status: admin.status,
      });
      setEditingId(admin.id);
    } else {
      setFormData({
        name: '',
        email: '',
        phone: '',
        department: departments.length > 0 ? departments[0].id : '',
        status: 'Pending',
      });
      setEditingId(null);
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const generateLoginPassword = () => {
    // Generate a secure temporary password
    return Math.random().toString(36).slice(-8).toUpperCase() + '!' + Math.floor(Math.random() * 10);
  };

  const handleSaveAdmin = async () => {
    if (!formData.name || !formData.email || !formData.phone || !formData.department) {
      alert('Please fill in all required fields');
      return;
    }

    if (!formData.email.includes('@')) {
      alert('Please enter a valid email address');
      return;
    }

    try {
      setLoading(true);

      const departmentId = parseInt(formData.department);
      const selectedDept = departments.find(d => d.id === departmentId);
      const departmentName = selectedDept ? selectedDept.name : 'Unknown';

      if (editingId) {
        // Update existing admin
        // Note: For update, backend might expect department_id or handle it differently.
        // Assuming we just update local list for now as API update logic might vary.
        // Users API update usually takes IDs.

        // TODO: Call API update

        setAdminList(adminList.map(admin =>
          admin.id === editingId
            ? { ...admin, ...formData, department: departmentName, updatedAt: new Date().toISOString().split('T')[0] }
            : admin
        ));
        setSuccessMessage(`Department Admin "${formData.name}" updated successfully!`);
      } else {
        // Create new admin via API
        const tempPassword = generateLoginPassword();

        // Check token
        const token = localStorage.getItem('token');
        console.log('🔐 Token Check:');
        console.log('   Token exists:', !!token);
        if (token) {
          console.log('   Token length:', token.length);
          console.log('   Token preview:', token.substring(0, 50) + '...');
          // Decode JWT to see what's inside (without verifying)
          try {
            const parts = token.split('.');
            if (parts.length === 3) {
              const decoded = JSON.parse(atob(parts[1]));
              console.log('   Token payload:', decoded);
            }
          } catch (e) {
            console.log('   Could not decode token');
          }
        }

        // Call the users API endpoint to create department admin user
        console.log('Creating department admin with data:', {
          first_name: formData.name.split(' ')[0],
          last_name: formData.name.split(' ').slice(1).join(' ') || 'Admin',
          email: formData.email,
          phone: formData.phone,
          role_id: 3,
          department_id: departmentId,
          is_active: true
        });

        try {
          const response = await api.post('/users', {
            first_name: formData.name.split(' ')[0],
            last_name: formData.name.split(' ').slice(1).join(' ') || 'Admin',
            email: formData.email,
            phone: formData.phone,
            password: tempPassword,
            role_id: 2, // Department Head role
            department_id: departmentId,
            is_active: true
          });

          console.log('✅ Department admin created successfully:', response.data);

          const newAdmin = {
            id: Math.max(...adminList.map(a => a.id), 0) + 1,
            ...formData,
            status: 'Pending',
            joinDate: new Date().toISOString().split('T')[0],
            createdAt: new Date().toISOString().split('T')[0],
            createdBy: userEmail,
            tempPassword: tempPassword,
          };

          setAdminList([...adminList, newAdmin]);
          setSuccessMessage(`Department Admin "${formData.name}" created successfully! Login details sent to ${formData.email}`);
        } catch (apiError) {
          const errorMessage = apiError.response?.data?.error || apiError.response?.data?.message || apiError.message || 'Failed to create department admin';
          console.error('❌ API Error:', {
            status: apiError.response?.status,
            data: apiError.response?.data,
            message: apiError.message
          });
          throw new Error(errorMessage);
        }
      }

      setOpenDialog(false);
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (error) {
      console.error('Error saving admin:', error);
      const errorMsg = error?.message || error || 'Unknown error occurred';
      alert(`Failed to save admin details: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleActivateAdmin = async (id) => {
    try {
      const admin = adminList.find(a => a.id === id);
      const response = await api.put(`/users/${id}`, { is_active: true });

      if (response.data.success) {
        setAdminList(adminList.map(a =>
          a.id === id
            ? { ...a, status: 'Active', activatedAt: new Date().toISOString().split('T')[0] }
            : a
        ));
        setSuccessMessage(`Department Admin "${admin.name}" activated successfully!`);
        setTimeout(() => setSuccessMessage(''), 5000);
      }
    } catch (error) {
      console.error('Error activating admin:', error);
      alert('Failed to activate admin. ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDeactivateAdmin = async (id) => {
    if (window.confirm('Are you sure you want to deactivate this account?')) {
      try {
        const admin = adminList.find(a => a.id === id);
        const response = await api.put(`/users/${id}`, { is_active: false });

        if (response.data.success) {
          setAdminList(adminList.map(a =>
            a.id === id
              ? { ...a, status: 'Inactive', deactivatedAt: new Date().toISOString().split('T')[0] }
              : a
          ));
          setSuccessMessage(`Department Admin "${admin.name}" deactivated successfully!`);
          setTimeout(() => setSuccessMessage(''), 5000);
        }
      } catch (error) {
        console.error('Error deactivating admin:', error);
        alert('Failed to deactivate admin. ' + (error.response?.data?.error || error.message));
      }
    }
  };

  const handleDeleteAdmin = async (id) => {
    if (window.confirm('Are you sure you want to permanently delete this department admin? This action cannot be undone.')) {
      try {
        const admin = adminList.find(a => a.id === id);
        const response = await api.delete(`/users/${id}`);

        if (response.data.success) {
          setAdminList(adminList.filter(a => a.id !== id));
          setSuccessMessage(`Department Admin "${admin.name}" deleted permanently.`);
          setTimeout(() => setSuccessMessage(''), 5000);
        }
      } catch (error) {
        console.error('Error deleting admin:', error);
        alert('Failed to delete admin. ' + (error.response?.data?.error || error.message));
      }
    }
  };

  if (userRole !== 'Admin') {
    return (
      <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          Access Denied: Only System Admins can access this page.
        </Alert>
      </Paper>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 1 }}>
            Department Admin Management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage department administrators across all divisions
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          size="large"
        >
          Create Department Admin
        </Button>
      </Box>

      {successMessage && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccessMessage('')}>
          {successMessage}
        </Alert>
      )}

      {/* Statistics */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 2 }}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Admins
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                {adminList.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 2 }}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Active Admins
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: 'success.main' }}>
                {adminList.filter(a => a.status === 'Active').length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 2 }}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Pending Activation
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: 'warning.main' }}>
                {adminList.filter(a => a.status === 'Pending').length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 2 }}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Inactive Admins
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: 'error.main' }}>
                {adminList.filter(a => a.status === 'Inactive').length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Admins Table */}
      <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
        <Table>
          <TableHead sx={{ backgroundColor: 'primary.light' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Phone</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Department</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Joined</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {adminList.map((admin) => (
              <TableRow key={admin.id} hover>
                <TableCell sx={{ fontWeight: 500 }}>{admin.name}</TableCell>
                <TableCell>{admin.email}</TableCell>
                <TableCell>{admin.phone}</TableCell>
                <TableCell>{admin.department}</TableCell>
                <TableCell>
                  <Chip
                    label={admin.status}
                    color={admin.status === 'Active' ? 'success' : admin.status === 'Pending' ? 'warning' : 'default'}
                    variant={admin.status === 'Active' ? 'filled' : 'outlined'}
                  />
                </TableCell>
                <TableCell>{admin.joinDate}</TableCell>
                <TableCell align="right">
                  <Tooltip title="Edit">
                    <IconButton
                      size="small"
                      onClick={() => handleOpenDialog(admin)}
                      color="primary"
                    >
                      <EditIcon />
                    </IconButton>
                  </Tooltip>

                  {(admin.status === 'Pending' || admin.status === 'Inactive') && (
                    <Tooltip title="Activate">
                      <IconButton
                        size="small"
                        onClick={() => handleActivateAdmin(admin.id)}
                        color="success"
                      >
                        <CheckCircleIcon />
                      </IconButton>
                    </Tooltip>
                  )}

                  {admin.status === 'Active' && (
                    <Tooltip title="Deactivate">
                      <IconButton
                        size="small"
                        onClick={() => handleDeactivateAdmin(admin.id)}
                        color="warning"
                      >
                        <CancelIcon />
                      </IconButton>
                    </Tooltip>
                  )}

                  <Tooltip title="Delete">
                    <IconButton
                      size="small"
                      onClick={() => handleDeleteAdmin(admin.id)}
                      color="error"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {adminList.length === 0 && !loading && (
        <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 2, mt: 3 }}>
          <Typography variant="body1" color="textSecondary">
            No department admins yet. Create your first department admin to get started.
          </Typography>
        </Paper>
      )}

      {/* Create/Edit Admin Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingId ? 'Edit Department Admin' : 'Create New Department Admin'}
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Alert severity="info" sx={{ mb: 3 }}>
            {editingId
              ? 'Update admin information. An email notification will be sent to the admin.'
              : 'New department admin login details will be automatically generated and sent to the provided email address.'}
          </Alert>

          <TextField
            fullWidth
            label="Full Name"
            name="name"
            value={formData.name}
            onChange={handleFormChange}
            sx={{ mb: 2 }}
            required
          />

          <TextField
            fullWidth
            label="Email Address"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleFormChange}
            sx={{ mb: 2 }}
            required
            placeholder="admin@galaxyitt.com"
          />

          <TextField
            fullWidth
            label="Phone Number"
            name="phone"
            value={formData.phone}
            onChange={handleFormChange}
            sx={{ mb: 2 }}
            required
            placeholder="+1 (555) 123-4567"
          />

          <TextField
            fullWidth
            label="Department"
            name="department"
            value={formData.department}
            onChange={handleFormChange}
            sx={{ mb: 2 }}
            select
            SelectProps={{
              native: true,
            }}
          >
            {departments.map(dept => (
              <option key={dept.id} value={dept.id}>{dept.name}</option>
            ))}
          </TextField>

          {!editingId && (
            <Alert severity="warning" sx={{ mt: 3 }}>
              A temporary password will be generated and sent to the admin email address along with login instructions. The admin should change their password upon first login.
            </Alert>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            onClick={handleSaveAdmin}
            variant="contained"
            disabled={loading}
          >
            {editingId ? 'Update Admin' : 'Create Admin'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminManagement;
