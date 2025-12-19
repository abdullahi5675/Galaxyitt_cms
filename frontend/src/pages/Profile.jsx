import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Grid,
  TextField,
  Avatar,
  Chip,
  Divider,
  IconButton,
  LinearProgress,
  Alert,
  Tab,
  Tabs,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  FormControlLabel,
  Switch,
} from '@mui/material';
import {
  Edit as EditIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Business as BusinessIcon,
  LocationOn as LocationIcon,
  CalendarToday as CalendarIcon,
  Security as SecurityIcon,
  Notifications as NotificationsIcon,
  History as HistoryIcon,
  Settings as SettingsIcon,
} from '@mui/icons-material';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';

const Profile = ({ userRole, userEmail }) => {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [tabValue, setTabValue] = useState(0);
  const [userData, setUserData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    role: '',
    department: '',
    joinDate: '',
    address: '',
    taxId: '',
    status: '',
  });

  const [formData, setFormData] = useState({ ...userData });
  const [activityLog, setActivityLog] = useState([]);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });


  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) {
      setTabValue(parseInt(tabParam));
    }

    if (searchParams.get('alert') === 'password_change_required') {
      alert('Security Alert: You must change your password before proceeding.');
    }

    fetchProfileData();
  }, [searchParams]);





  const fetchProfileData = async () => {
    setLoading(true);
    try {
      // Fetch profile data from backend
      const response = await api.get('/auth/profile');

      if (response.data && response.data.user) {
        const user = response.data.user;
        const userData = {
          id: user.id,
          name: `${user.first_name || ''} ${user.last_name || ''}`.trim(),
          first_name: user.first_name || '',
          last_name: user.last_name || '',
          email: user.email || '',
          phone: user.phone || '',
          company: user.company_name || '',
          address: user.address || '',
          role: user.role || userRole,
          // Handle department mapping from various possible backend responses
          department: user.department_name || (user.Department ? user.Department.name : 'N/A'),
          department_id: user.department_id,
          taxId: user.tax_id || '',
          status: user.is_active ? 'Active' : 'Inactive',
          joinDate: user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A',
        };

        console.log('Processed User Data:', userData); // Debug log

        setUserData(userData);
        setFormData(userData);

        // Set preferences and notification settings from backend


        // Fetch activity log
        fetchActivityLog();
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      setUserData({
        name: 'Error loading profile',
        email: userEmail,
        role: userRole,
        status: 'Unknown'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchActivityLog = async () => {
    try {
      const response = await api.get('/users/profile/activity-log?limit=10');
      if (response.data && response.data.activities) {
        setActivityLog(response.data.activities);
      }
    } catch (error) {
      console.error('Error fetching activity log:', error);
    }
  };

  const fetchRoleSpecificData = async (role, userId) => {
    try {
      let endpoint = '';
      if (role === 'Customer') {
        endpoint = '/api/customer/dashboard';
      } else if (role === 'Department Head') {
        endpoint = `/api/departments/dashboard/${userData.department_id || 1}`; // Assuming dept ID is available or fetched
      } else if (role === 'Admin') {
        endpoint = '/api/admin/dashboard';
      }

      if (endpoint) {
        // const response = await api.get(endpoint);
        // Process specific dashboard data here if we were to show it on profile
        console.log(`Would fetch specific dashboard data for ${role} from ${endpoint}`);
      }
    } catch (error) {
      console.error('Error fetching role specific data:', error);
    }
  };

  const handleEdit = () => {
    setFormData({ ...userData });
    setEditing(true);
  };

  const handleSave = () => {
    setUserData({ ...formData });
    setEditing(false);
    // Here you would typically make an API call to save the data
    alert('Profile updated successfully!');
  };

  const handleCancel = () => {
    setEditing(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleUpdatePassword = async () => {
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      alert('Please fill in all password fields');
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      alert('New passwords do not match');
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      alert('New password must be at least 6 characters long');
      return;
    }

    try {
      const response = await api.post('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
        confirmPassword: passwordForm.confirmPassword
      });

      if (response.data && response.data.success) {
        alert('Password updated successfully!');
        setPasswordForm({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
      }
    } catch (error) {
      console.error('Error updating password:', error);
      alert(error.response?.data?.error || 'Failed to update password');
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <LinearProgress sx={{ width: '50%' }} />
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
          My Profile
        </Typography>
        {!editing ? (
          <Button
            variant="contained"
            startIcon={<EditIcon />}
            onClick={handleEdit}
          >
            Edit Profile
          </Button>
        ) : (
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="outlined"
              startIcon={<CancelIcon />}
              onClick={handleCancel}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              startIcon={<SaveIcon />}
              onClick={handleSave}
            >
              Save Changes
            </Button>
          </Box>
        )}
      </Box>

      <Paper sx={{ mb: 4, borderRadius: 3 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tabValue} onChange={handleTabChange} aria-label="profile tabs">
            <Tab label="Profile Information" icon={<Box sx={{ mr: 1, display: 'flex' }}><BusinessIcon /></Box>} iconPosition="start" />
            <Tab label="Security" icon={<Box sx={{ mr: 1, display: 'flex' }}><SecurityIcon /></Box>} iconPosition="start" />
            <Tab label="Activity Log" icon={<Box sx={{ mr: 1, display: 'flex' }}><HistoryIcon /></Box>} iconPosition="start" />
          </Tabs>
        </Box>

        {/* Profile Information Tab */}
        {tabValue === 0 && (
          <Box sx={{ p: 3 }}>
            <Grid container spacing={4}>
              <Grid item xs={12} md={4} sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                borderRight: { md: 1 },
                borderColor: { md: 'divider' }
              }}>
                <Avatar
                  sx={{ width: 120, height: 120, mb: 2, bgcolor: 'primary.main', fontSize: '3rem' }}
                >
                  {userData.first_name ? userData.first_name[0] : 'U'}
                </Avatar>
                <Typography variant="h5" sx={{ fontWeight: 600 }}>{userData.name}</Typography>
                <Typography variant="body1" color="text.secondary" gutterBottom>{userData.role}</Typography>
                <Chip
                  label={userData.status}
                  color={userData.status === 'Active' ? 'success' : 'default'}
                  size="small"
                  sx={{ mt: 1, mb: 3 }}
                />

                <Box sx={{ width: '100%', mt: 2, textAlign: 'left' }}>
                  <Typography variant="subtitle2" gutterBottom sx={{ display: 'flex', alignItems: 'center', color: 'text.secondary' }}>
                    <EmailIcon fontSize="small" sx={{ mr: 1 }} /> Email
                  </Typography>
                  <Typography variant="body1" paragraph>{userData.email}</Typography>

                  <Typography variant="subtitle2" gutterBottom sx={{ display: 'flex', alignItems: 'center', color: 'text.secondary' }}>
                    <PhoneIcon fontSize="small" sx={{ mr: 1 }} /> Phone
                  </Typography>
                  <Typography variant="body1" paragraph>{userData.phone || 'Not provided'}</Typography>

                  <Typography variant="subtitle2" gutterBottom sx={{ display: 'flex', alignItems: 'center', color: 'text.secondary' }}>
                    <CalendarIcon fontSize="small" sx={{ mr: 1 }} /> Joined
                  </Typography>
                  <Typography variant="body1">{userData.joinDate || 'N/A'}</Typography>
                </Box>
              </Grid>

              <Grid item xs={12} md={8}>
                <Typography variant="h6" sx={{ mb: 3, fontWeight: 600 }}>UserDetails</Typography>
                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      label="First Name"
                      name="first_name"
                      value={editing ? formData.first_name : userData.first_name}
                      onChange={handleChange}
                      disabled={!editing}
                      variant={editing ? 'outlined' : 'filled'}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      label="Last Name"
                      name="last_name"
                      value={editing ? formData.last_name : userData.last_name}
                      onChange={handleChange}
                      disabled={!editing}
                      variant={editing ? 'outlined' : 'filled'}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      label="Company Name"
                      name="company"
                      value={editing ? formData.company : userData.company}
                      onChange={handleChange}
                      disabled={!editing}
                      variant={editing ? 'outlined' : 'filled'}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      label="Department"
                      name="department"
                      value={userData.department}
                      disabled
                      variant="filled"
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Address"
                      name="address"
                      value={editing ? formData.address : userData.address}
                      onChange={handleChange}
                      disabled={!editing}
                      multiline
                      rows={2}
                      variant={editing ? 'outlined' : 'filled'}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      label="Tax ID"
                      name="taxId"
                      value={editing ? formData.taxId : userData.taxId}
                      onChange={handleChange}
                      disabled={!editing}
                      variant={editing ? 'outlined' : 'filled'}
                    />
                  </Grid>
                </Grid>
              </Grid>
            </Grid>
          </Box>
        )}

        {/* Security Tab */}
        {tabValue === 1 && (
          <Paper sx={{ p: 4, borderRadius: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
              Security Settings
            </Typography>

            <Grid container spacing={4}>
              <Grid item xs={12} md={6}>
                <Card sx={{ p: 3, borderRadius: 2 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                    Change Password
                  </Typography>
                  <TextField
                    fullWidth
                    label="Current Password"
                    type="password"
                    name="currentPassword"
                    value={passwordForm.currentPassword}
                    onChange={handlePasswordChange}
                    sx={{ mb: 2 }}
                  />
                  <TextField
                    fullWidth
                    label="New Password"
                    type="password"
                    name="newPassword"
                    value={passwordForm.newPassword}
                    onChange={handlePasswordChange}
                    sx={{ mb: 2 }}
                  />
                  <TextField
                    fullWidth
                    label="Confirm New Password"
                    type="password"
                    name="confirmPassword"
                    value={passwordForm.confirmPassword}
                    onChange={handlePasswordChange}
                    sx={{ mb: 3 }}
                  />
                  <Button variant="contained" onClick={handleUpdatePassword}>
                    Update Password
                  </Button>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card sx={{ p: 3, borderRadius: 2 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                    Two-Factor Authentication
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Add an extra layer of security to your account by enabling two-factor authentication.
                  </Typography>
                  <FormControlLabel
                    control={<Switch />}
                    label="Enable 2FA"
                  />
                  <Button variant="outlined" sx={{ mt: 2 }}>
                    Configure 2FA
                  </Button>
                </Card>
              </Grid>

              <Grid item xs={12}>
                <Card sx={{ p: 3, borderRadius: 2 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                    Active Sessions
                  </Typography>
                  <List>
                    {activityLog.slice(0, 3).map((log) => (
                      <ListItem key={log.id} divider>
                        <ListItemText
                          primary={log.action}
                          secondary={`${log.timestamp} - IP: ${log.ip_address}`}
                        />
                        <Button size="small" color="error">
                          Revoke
                        </Button>
                      </ListItem>
                    ))}
                  </List>
                </Card>
              </Grid>
            </Grid>
          </Paper>
        )}



        {/* Activity Log Tab */}
        {tabValue === 2 && (
          <Paper sx={{ p: 3, borderRadius: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
              Activity History
            </Typography>

            <List>
              {activityLog.map((log, index) => (
                <React.Fragment key={log.id}>
                  <ListItem>
                    <ListItemAvatar>
                      <Avatar sx={{ bgcolor: 'primary.light' }}>
                        <HistoryIcon />
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={log.action}
                      secondary={`${log.timestamp} - IP: ${log.ip_address}`}
                    />
                  </ListItem>
                  {index < activityLog.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>

            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
              <Button variant="outlined">
                Load More
              </Button>
            </Box>
          </Paper>
        )}


      </Paper>
    </Box>
  );
};

export default Profile;
