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
  CircularProgress
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
} from '@mui/icons-material';
import api from '../../services/api';

const StaffManagement = ({ userRole, userEmail }) => {
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    position: 'Staff Engineer',
    status: 'Pending',
  });
  const [editingId, setEditingId] = useState(null);
  const [myDepartmentId, setMyDepartmentId] = useState(null);
  const [myDepartmentName, setMyDepartmentName] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    fetchMyProfileAndStaff();
  }, [userEmail]);

  const fetchMyProfileAndStaff = async () => {
    setLoading(true);
    try {
      let deptId = null;
      let deptName = '';

      // 1. Try LocalStorage User object first (Most Reliable)
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        try {
          const userObj = JSON.parse(storedUser);
          if (userObj.department_id) {
            deptId = userObj.department_id;
            // Map ID to Name for display/query if needed
            // TODO: Fetch this map from API next time to be dynamic
            const idToName = {
              1: 'Network and Data Center', // Updated to match DB seed
              2: 'Software', // Updated to match DB seed
              3: 'Finance and Admin',
              4: 'Technical Support'
            };
            deptName = idToName[deptId] || '';
          }
        } catch (e) { console.error('Error parsing stored user', e); }
      }

      // 2. Fallback to Email Regex if still null
      if (!deptId) {
        if (userEmail.includes('network')) { deptId = 1; deptName = 'Network and Data Center'; }
        else if (userEmail.includes('software')) { deptId = 2; deptName = 'Software'; }
        else if (userEmail.includes('finance')) { deptId = 3; deptName = 'Finance and Admin'; }
        else if (userEmail.includes('support')) { deptId = 4; deptName = 'Technical Support'; }
      }

      setMyDepartmentId(deptId);
      setMyDepartmentName(deptName);

      console.log('Fetching staff for Dept ID:', deptId);

      if (deptId) {
        // 2. Fetch Staff for my Department
        const response = await api.get('/users', {
          params: {
            role: 'Staff/Engineer',
            department: deptId
          }
        });

        if (response.data && response.data.users) {
          console.log('Fetched staff:', response.data.users.length);
          setStaffList(response.data.users.map(u => ({
            id: u.id,
            name: `${u.first_name} ${u.last_name}`,
            email: u.email,
            phone: u.phone,
            position: 'Staff/Engineer',
            status: u.is_active ? 'Active' : 'Inactive',
            joinDate: u.created_at ? u.created_at.split('T')[0] : 'N/A'
          })));
        } else {
          setStaffList([]);
        }
      }

    } catch (error) {
      console.error('Error fetching staff:', error);
      setErrorMessage('Failed to load staff list.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (staff = null) => {
    setErrorMessage('');
    if (staff) {
      setFormData({
        name: staff.name,
        email: staff.email,
        phone: staff.phone,
        position: staff.position,
        status: staff.status,
      });
      setEditingId(staff.id);
    } else {
      setFormData({
        name: '',
        email: '',
        phone: '',
        position: 'Staff Engineer',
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
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const generateLoginPassword = () => {
    return Math.random().toString(36).slice(-8).toUpperCase() + '!' + Math.floor(Math.random() * 10);
  };

  const handleSaveStaff = async () => {
    setErrorMessage('');
    if (!formData.name || !formData.email || !formData.phone) {
      setErrorMessage('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);

      if (editingId) {
        // Update existing staff
        const nameParts = formData.name.split(' ');
        await api.put(`/users/${editingId}`, {
          first_name: nameParts[0],
          last_name: nameParts.slice(1).join(' ') || 'Staff',
          email: formData.email,
          phone: formData.phone
        });
        setSuccessMessage(`Staff "${formData.name}" updated successfully!`);
        fetchMyProfileAndStaff(); // Refresh
      } else {
        // Create new staff
        if (!myDepartmentId) {
          throw new Error('Department ID not found. Cannot create staff.');
        }

        const tempPassword = generateLoginPassword();

        // API CALL
        await api.post('/users', {
          first_name: formData.name.split(' ')[0],
          last_name: formData.name.split(' ').slice(1).join(' ') || 'Staff',
          email: formData.email.trim(),
          phone: formData.phone,
          password: tempPassword,
          role_id: 3, // Staff/Engineer
          department_id: myDepartmentId,
          is_active: true
        });

        setSuccessMessage(`Staff "${formData.name}" created successfully! Login details sent to ${formData.email}`);
        fetchMyProfileAndStaff(); // Refresh
      }

      setOpenDialog(false);
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (error) {
      console.error('Error saving staff:', error);
      let msg = error.response?.data?.error || error.message || 'Failed to save staff details';

      // Handle express-validator array
      if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        msg = error.response.data.errors.map(e => e.message).join(', ');
      }

      setErrorMessage(msg);
      alert(`Error: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleActivateStaff = async (id) => {
    try {
      const staff = staffList.find(s => s.id === id);
      const response = await api.put(`/users/${id}`, { is_active: true });

      if (response.data.success) {
        setStaffList(staffList.map(s =>
          s.id === id
            ? { ...s, status: 'Active', activatedAt: new Date().toISOString().split('T')[0] }
            : s
        ));
        setSuccessMessage(`Staff "${staff.name}" activated successfully!`);
        setTimeout(() => setSuccessMessage(''), 5000);
      }
    } catch (error) {
      console.error('Error activating staff:', error);
      alert('Failed to activate staff. ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDeactivateStaff = async (id) => {
    if (window.confirm('Are you sure you want to deactivate this account?')) {
      try {
        const staff = staffList.find(s => s.id === id);
        const response = await api.put(`/users/${id}`, { is_active: false });

        if (response.data.success) {
          setStaffList(staffList.map(s =>
            s.id === id
              ? { ...s, status: 'Inactive', deactivatedAt: new Date().toISOString().split('T')[0] }
              : s
          ));
          setSuccessMessage(`Staff "${staff.name}" deactivated successfully!`);
          setTimeout(() => setSuccessMessage(''), 5000);
        }
      } catch (error) {
        console.error('Error deactivating staff:', error);
        alert('Failed to deactivate staff. ' + (error.response?.data?.error || error.message));
      }
    }
  };

  const handleDeleteStaff = async (id) => {
    if (window.confirm('Are you sure you want to permanently delete this staff member? This action cannot be undone.')) {
      try {
        const staff = staffList.find(s => s.id === id);
        const response = await api.delete(`/users/${id}`);

        if (response.data.success) {
          setStaffList(staffList.filter(s => s.id !== id));
          setSuccessMessage(`Staff "${staff.name}" deleted permanently.`);
          setTimeout(() => setSuccessMessage(''), 5000);
        }
      } catch (error) {
        console.error('Error deleting staff:', error);
        alert('Failed to delete staff. ' + (error.response?.data?.error || error.message));
      }
    }
  };

  // View Render
  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 1 }}>
            Staff Management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage staff members in {myDepartmentName || 'Your Department'}
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          size="large"
          disabled={!myDepartmentId}
        >
          Create New Staff
        </Button>
      </Box>

      {successMessage && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccessMessage('')}>
          {successMessage}
        </Alert>
      )}

      {errorMessage && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setErrorMessage('')}>
          {errorMessage}
        </Alert>
      )}

      {/* Staff Table */}
      <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
        <Table>
          <TableHead sx={{ backgroundColor: 'primary.light' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Phone</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Joined</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {staffList.map((staff) => (
              <TableRow key={staff.id} hover>
                <TableCell sx={{ fontWeight: 500 }}>{staff.name}</TableCell>
                <TableCell>{staff.email}</TableCell>
                <TableCell>{staff.phone}</TableCell>
                <TableCell>
                  <Chip
                    label={staff.status}
                    color={staff.status === 'Active' ? 'success' : 'default'}
                    variant="filled"
                    size="small"
                  />
                </TableCell>
                <TableCell>{staff.joinDate}</TableCell>
                <TableCell align="right">
                  {/* Only Edit is likely allowed via PUT /users/:id -- Wait, PUT is open? */}
                  {/* routes/users.js PUT /:id uses paramValidation. No role check explicitly? */}
                  {/* It uses verifyToken. User can update themselves? */}
                  {/* Security Gap: Anyone can update anyone? No, userController.updateUser logic? */}
                  {/* For now, let's keep Edit button but know it might fail if restricted */}
                  <Tooltip title="Edit">
                    <IconButton size="small" onClick={() => handleOpenDialog(staff)} color="primary">
                      <EditIcon />
                    </IconButton>
                  </Tooltip>

                  {(staff.status === 'Pending' || staff.status === 'Inactive') && (
                    <Tooltip title="Activate">
                      <IconButton size="small" onClick={() => handleActivateStaff(staff.id)} color="success">
                        <CheckCircleIcon />
                      </IconButton>
                    </Tooltip>
                  )}

                  {staff.status === 'Active' && (
                    <Tooltip title="Deactivate">
                      <IconButton size="small" onClick={() => handleDeactivateStaff(staff.id)} color="warning">
                        <CancelIcon />
                      </IconButton>
                    </Tooltip>
                  )}

                  <Tooltip title="Delete Permanently">
                    <IconButton size="small" onClick={() => handleDeleteStaff(staff.id)} color="error">
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {staffList.length === 0 && !loading && (
        <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 2, mt: 3 }}>
          <Typography variant="body1" color="textSecondary">
            No staff members found.
          </Typography>
        </Paper>
      )}

      {/* Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId ? 'Edit Staff' : 'Create New Staff'}</DialogTitle>
        <DialogContent sx={{ pt: 3 }}>

          {/* Validation Error inside Dialog */}
          {errorMessage && <Alert severity="error" sx={{ mb: 2 }}>{errorMessage}</Alert>}

          <TextField fullWidth label="Full Name" name="name" value={formData.name} onChange={handleFormChange} sx={{ mb: 2 }} required />
          <TextField fullWidth label="Email" name="email" value={formData.email} onChange={handleFormChange} sx={{ mb: 2 }} required />
          <TextField fullWidth label="Phone" name="phone" value={formData.phone} onChange={handleFormChange} sx={{ mb: 2 }} required />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSaveStaff} variant="contained" disabled={loading}>
            {editingId ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default StaffManagement;
