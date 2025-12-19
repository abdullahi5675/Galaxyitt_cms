import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  TextField,
  Grid,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  LinearProgress,
  Checkbox,
  FormControlLabel,
  CircularProgress,
} from '@mui/material';
import {
  DataGrid,
  GridToolbar,
  GridActionsCellItem,
} from '@mui/x-data-grid';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon,
  CheckCircle as CheckIcon,
  Refresh as RefreshIcon,
  FilterList as FilterIcon,
  CloudUpload as CloudUploadIcon,
} from '@mui/icons-material';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';

const ServiceRequests = ({ userRole }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [openCreateForm, setOpenCreateForm] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');

  const [formData, setFormData] = useState({
    serviceType: '',
    title: '',
    description: '',
    priority: 'Medium',
    department: '',
    isSiteSurveyNeeded: false,
    documents: [],
  });
  const [uploading, setUploading] = useState(false);
  const [services, setServices] = useState([]);
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    // Check if new=true in query parameters
    if (searchParams.get('new') === 'true') {
      setOpenCreateForm(true);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchRequests();
    fetchFormDataSync();
  }, []);

  // Effect to handle query param when requests change
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const requestId = params.get('id');
    if (requestId && requests.length > 0 && !selectedRequest) {
      handleViewRequest(parseInt(requestId) || requestId); // Handle numeric or string ID
    }
  }, [location.search, requests]);

  const fetchFormDataSync = async () => {
    try {
      const [servicesRes, deptsRes] = await Promise.all([
        api.get('/services'),
        api.get('/departments')
      ]);

      if (servicesRes.data && servicesRes.data.services) {
        setServices(servicesRes.data.services);
      }

      if (deptsRes.data && deptsRes.data.departments) {
        // Filter out Finance and Support if they still exist in API return
        const validDepts = deptsRes.data.departments.filter(d =>
          d.name.includes('Software') || d.name.includes('Network')
        );
        setDepartments(validDepts);
      }
    } catch (error) {
      console.error('Error fetching form data:', error);
    }
  };

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const response = await api.get('/service-requests');
      if (response.data && response.data.serviceRequests) {
        const formatted = response.data.serviceRequests.map(req => ({
          id: req.id,
          trackingId: req.tracking_id,
          title: req.title,
          description: req.description,
          status: req.status,
          priority: req.priority,
          createdAt: new Date(req.created_at).toLocaleDateString(),
          customer: req.Customer ? `${req.Customer.first_name} ${req.Customer.last_name}` : 'N/A',
          company: req.Customer?.company_name || 'N/A',
          serviceType: req.Service?.name || 'N/A',
          department: req.Department?.name || 'N/A'
        }));
        setRequests(formatted);
      } else {
        setRequests([]);
      }
      setLoading(false);
    } catch (error) {
      console.error('Error fetching service requests:', error);
      setRequests([]);
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'completed': return 'success';
      case 'in progress': return 'warning';
      case 'pending': return 'info';
      case 'submitted': return 'primary';
      case 'pending approval': return 'secondary';
      default: return 'default';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority.toLowerCase()) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const handleViewRequest = (id) => {
    const request = requests.find(req => req.id === id);
    setSelectedRequest(request);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedRequest(null);
  };

  const handleOpenCreateForm = () => {
    setOpenCreateForm(true);
  };

  const handleCloseCreateForm = () => {
    setOpenCreateForm(false);
    // Clear form data
    setFormData({
      serviceType: '',
      title: '',
      description: '',
      priority: 'Medium',
      department: '',
      isSiteSurveyNeeded: false,
      documents: [],
    });
    // Remove query parameter from URL
    navigate('/service-requests');
  };

  const handleFormChange = (e) => {
    const { name, value, checked, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploading(true);
    const newDocuments = [];

    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);

        const response = await api.post('/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        if (response.data.success) {
          newDocuments.push({
            name: file.name,
            path: response.data.data.path
          });
        }
      }

      setFormData(prev => ({
        ...prev,
        documents: [...prev.documents, ...newDocuments]
      }));
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload files: ' + (error.response?.data?.message || error.message));
    } finally {
      setUploading(false);
    }
  };

  const removeDocument = (index) => {
    setFormData(prev => ({
      ...prev,
      documents: prev.documents.filter((_, i) => i !== index)
    }));
  };

  const handleSubmitRequest = async () => {
    if (!formData.title || !formData.description || !formData.serviceType || !formData.department) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      // Get User ID from localStorage
      const userStr = localStorage.getItem('user');
      let customerId = null;
      if (userStr) {
        try {
          const userObj = JSON.parse(userStr);
          customerId = userObj.id;
        } catch (e) {
          console.error("Error parsing user from localStorage", e);
        }
      }

      if (!customerId) {
        alert("Could not identify current user. Please log in again.");
        return;
      }

      await api.post('/service-requests', {
        title: formData.title,
        description: formData.description,
        service_id: formData.serviceType, // Now mapped to ID via Select value
        department_id: formData.department, // Now mapped to ID via Select value
        customer_id: customerId,
        priority: formData.priority,
        is_site_survey_needed: formData.isSiteSurveyNeeded,
        documents: formData.documents.map(d => ({ name: d.name, path: d.path }))
      });

      // Refresh list
      fetchRequests();
      setOpenCreateForm(false);
      setFormData({
        serviceType: '',
        title: '',
        description: '',
        priority: 'Medium',
        department: '',
        isSiteSurveyNeeded: false,
        documents: [],
      });
      alert('Service request created successfully!');
    } catch (error) {
      console.error('Error creating request:', error);
      alert('Failed to create request: ' + (error.response?.data?.errors?.[0]?.msg || error.message || error.response?.data?.error));
    }
  };

  const handleUpdateStatus = (id, newStatus) => {
    setRequests(prev => prev.map(req =>
      req.id === id ? { ...req, status: newStatus } : req
    ));
  };

  const columns = [
    { field: 'trackingId', headerName: 'Tracking ID', width: 150 },
    { field: 'customer', headerName: 'Customer', width: 150 },
    { field: 'company', headerName: 'Company', width: 150 },
    { field: 'serviceType', headerName: 'Service Type', width: 200 },
    { field: 'department', headerName: 'Department', width: 180 },
    {
      field: 'status',
      headerName: 'Status',
      width: 150,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color={getStatusColor(params.value)}
          sx={{ fontWeight: 600 }}
        />
      ),
    },
    {
      field: 'priority',
      headerName: 'Priority',
      width: 120,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          variant="outlined"
          color={getPriorityColor(params.value)}
        />
      ),
    },

    { field: 'createdAt', headerName: 'Created', width: 120 },
    {
      field: 'actions',
      headerName: 'Actions',
      type: 'actions',
      width: 150,
      getActions: (params) => {
        const actions = [
          <GridActionsCellItem
            key="view"
            icon={<ViewIcon />}
            label="View"
            onClick={() => handleViewRequest(params.id)}
          />,
          <GridActionsCellItem
            key="edit"
            icon={<EditIcon />}
            label="Edit"
            onClick={() => console.log('Edit', params.id)}
            showInMenu
          />,
        ];

        if (userRole === 'Admin') {
          actions.push(
            <GridActionsCellItem
              key="delete"
              icon={<DeleteIcon />}
              label="Delete"
              onClick={() => console.log('Delete', params.id)}
              showInMenu
            />
          );
        }

        return actions;
      },
    },
  ];

  const filteredRequests = requests.filter(request => {
    if (filterStatus !== 'all' && request.status !== filterStatus) return false;
    if (filterPriority !== 'all' && request.priority !== filterPriority) return false;
    return true;
  });

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 1 }}>
            Service Requests
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Manage and track all service requests
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<FilterIcon />}
            onClick={() => console.log('Filter')}
          >
            Filter
          </Button>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={fetchRequests}
          >
            Refresh
          </Button>
          {(userRole === 'Customer' || userRole === 'Office User' || userRole === 'Admin') && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleOpenCreateForm}
            >
              New Request
            </Button>
          )}
        </Box>
      </Box>

      {/* Filters */}
      <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
        <Grid container spacing={3}>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={filterStatus}
                label="Status"
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <MenuItem value="all">All Status</MenuItem>
                <MenuItem value="Submitted">Submitted</MenuItem>
                <MenuItem value="Pending">Pending</MenuItem>
                <MenuItem value="In Progress">In Progress</MenuItem>
                <MenuItem value="Completed">Completed</MenuItem>
                <MenuItem value="Pending Approval">Pending Approval</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth>
              <InputLabel>Priority</InputLabel>
              <Select
                value={filterPriority}
                label="Priority"
                onChange={(e) => setFilterPriority(e.target.value)}
              >
                <MenuItem value="all">All Priorities</MenuItem>
                <MenuItem value="High">High</MenuItem>
                <MenuItem value="Medium">Medium</MenuItem>
                <MenuItem value="Low">Low</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              label="Search Tracking ID"
              variant="outlined"
            />
          </Grid>
        </Grid>
      </Paper>

      {/* Statistics */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={6} sm={3}>
          <Paper sx={{ p: 2, textAlign: 'center', borderRadius: 3 }}>
            <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main' }}>
              {requests.length}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Total Requests
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Paper sx={{ p: 2, textAlign: 'center', borderRadius: 3 }}>
            <Typography variant="h4" sx={{ fontWeight: 700, color: 'warning.main' }}>
              {requests.filter(r => r.status === 'Pending').length}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Pending
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Paper sx={{ p: 2, textAlign: 'center', borderRadius: 3 }}>
            <Typography variant="h4" sx={{ fontWeight: 700, color: 'info.main' }}>
              {requests.filter(r => r.status === 'In Progress').length}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              In Progress
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Paper sx={{ p: 2, textAlign: 'center', borderRadius: 3 }}>
            <Typography variant="h4" sx={{ fontWeight: 700, color: 'success.main' }}>
              {requests.filter(r => r.status === 'Completed').length}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Completed
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Data Grid */}
      <Paper sx={{ height: 600, width: '100%', borderRadius: 3 }}>
        <DataGrid
          rows={filteredRequests}
          columns={columns}
          loading={loading}
          pageSize={10}
          rowsPerPageOptions={[10, 25, 50]}
          checkboxSelection={userRole === 'Admin' || userRole === 'Office User'}
          disableSelectionOnClick
          components={{
            Toolbar: GridToolbar,
          }}
          sx={{
            border: 'none',
            '& .MuiDataGrid-columnHeaders': {
              backgroundColor: '#f8f9fa',
              borderRadius: '12px 12px 0 0',
            },
          }}
        />
      </Paper>

      {/* Request Details Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Request Details: {selectedRequest?.trackingId}
          </Typography>
        </DialogTitle>
        <DialogContent>
          {selectedRequest && (
            <Box sx={{ mt: 2 }}>
              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Customer
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {selectedRequest.customer} ({selectedRequest.company})
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Service Type
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {selectedRequest.serviceType}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Department
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {selectedRequest.department}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Status
                  </Typography>
                  <Chip
                    label={selectedRequest.status}
                    color={getStatusColor(selectedRequest.status)}
                    sx={{ fontWeight: 600 }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Priority
                  </Typography>
                  <Chip
                    label={selectedRequest.priority}
                    variant="outlined"
                    color={getPriorityColor(selectedRequest.priority)}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Assigned To
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {selectedRequest.assignedTo}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Created Date
                  </Typography>
                  <Typography variant="body1">
                    {selectedRequest.createdAt}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Estimated Completion
                  </Typography>
                  <Typography variant="body1">
                    {selectedRequest.estimatedCompletion || 'Not set'}
                  </Typography>
                </Grid>
                {selectedRequest.completedAt && (
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Completed Date
                    </Typography>
                    <Typography variant="body1">
                      {selectedRequest.completedAt}
                    </Typography>
                  </Grid>
                )}
              </Grid>
              <Grid item xs={12}>
                <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                  Documents
                </Typography>
                {selectedRequest.documents && selectedRequest.documents !== '[]' ? (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    {(() => {
                      try {
                        const docs = typeof selectedRequest.documents === 'string'
                          ? JSON.parse(selectedRequest.documents)
                          : selectedRequest.documents;

                        if (!Array.isArray(docs)) return <Typography variant="caption">No documents</Typography>;

                        return docs.map((doc, index) => (
                          <Button
                            key={index}
                            href={`http://localhost:5000${doc.path.startsWith('/') || doc.path.startsWith('\\') ? '' : '/'}${doc.path.replace(/\\/g, '/')}`}
                            target="_blank"
                            color="primary"
                            size="small"
                            sx={{ justifyContent: 'flex-start', textTransform: 'none' }}
                          >
                            View: {doc.name}
                          </Button>
                        ));
                      } catch (e) {
                        return <Typography variant="caption" color="error">Error loading documents</Typography>;
                      }
                    })()}
                  </Box>
                ) : (
                  <Typography variant="body2">No documents attached</Typography>
                )}
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Close</Button>
          {(userRole === 'Department Head' || userRole === 'Staff/Engineer' || userRole === 'Admin') && (
            <Button
              variant="contained"
              onClick={() => handleUpdateStatus(selectedRequest.id, 'In Progress')}
            >
              Start Progress
            </Button>
          )}
          {(userRole === 'Department Head' || userRole === 'Staff/Engineer' || userRole === 'Admin') && (
            <Button
              variant="contained"
              color="success"
              onClick={() => handleUpdateStatus(selectedRequest.id, 'Completed')}
            >
              Mark Complete
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Create New Request Form Dialog */}
      <Dialog
        open={openCreateForm}
        onClose={handleCloseCreateForm}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 600, fontSize: '1.2rem' }}>
          Create New Service Request
        </DialogTitle>
        <DialogContent sx={{ py: 3 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            <TextField
              fullWidth
              label="Title"
              name="title"
              value={formData.title}
              onChange={handleFormChange}
              placeholder="Enter request title"
              required
            />
            <TextField
              fullWidth
              label="Description"
              name="description"
              value={formData.description}
              onChange={handleFormChange}
              placeholder="Describe your service request"
              multiline
              rows={4}
              required
            />
            <FormControl fullWidth required>
              <InputLabel>Service Type</InputLabel>
              <Select
                name="serviceType"
                value={formData.serviceType}
                label="Service Type"
                onChange={handleFormChange}
              >
                <MenuItem value="">Select a service type</MenuItem>
                {services.length > 0 ? (
                  services.map(service => (
                    <MenuItem key={service.id} value={service.id}>{service.name}</MenuItem>
                  ))
                ) : (
                  <MenuItem disabled>No services available</MenuItem>
                )}
              </Select>
            </FormControl>
            <FormControl fullWidth required>
              <InputLabel>Department</InputLabel>
              <Select
                name="department"
                value={formData.department}
                label="Department"
                onChange={handleFormChange}
              >
                <MenuItem value="">Select a department</MenuItem>
                {departments.length > 0 ? (
                  departments.map(dept => (
                    <MenuItem key={dept.id} value={dept.id}>{dept.name}</MenuItem>
                  ))
                ) : (
                  <MenuItem disabled>No departments available</MenuItem>
                )}
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>Priority</InputLabel>
              <Select
                name="priority"
                value={formData.priority}
                label="Priority"
                onChange={handleFormChange}
              >
                <MenuItem value="Low">Low</MenuItem>
                <MenuItem value="Medium">Medium</MenuItem>
                <MenuItem value="High">High</MenuItem>
              </Select>
            </FormControl>

            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.isSiteSurveyNeeded}
                  onChange={handleFormChange}
                  name="isSiteSurveyNeeded"
                  color="primary"
                />
              }
              label="Site Survey Needed?"
            />

            <Box>
              <InputLabel shrink>Attachments</InputLabel>
              <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
                <Button
                  component="label"
                  variant="outlined"
                  startIcon={<CloudUploadIcon />}
                  disabled={uploading}
                >
                  Upload Files
                  <input
                    type="file"
                    hidden
                    multiple
                    onChange={handleFileUpload}
                  />
                </Button>
                {uploading && <CircularProgress size={24} />}
              </Box>

              <Grid container spacing={1}>
                {formData.documents.map((doc, index) => (
                  <Grid item key={index}>
                    <Chip
                      label={doc.name}
                      onDelete={() => removeDocument(index)}
                      variant="outlined"
                    />
                  </Grid>
                ))}
              </Grid>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseCreateForm}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSubmitRequest}
          >
            Create Request
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ServiceRequests;
