import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  TextField,
  Grid,
  Card,
  CardContent,
  CardActions,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
  Avatar,
  Rating,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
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
  Refresh as RefreshIcon,
  FilterList as FilterIcon,
  CheckCircle as ActiveIcon,
  Computer as NetworkIcon,
  Code as SoftwareIcon,
  AccountBalance as FinanceIcon,
  SupportAgent as SupportIcon,
  Star as StarIcon,
  AttachMoney as MoneyIcon,
  Schedule as ScheduleIcon,
} from '@mui/icons-material';
import api from '../../services/api';

const Services = ({ userRole }) => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [filterDepartment, setFilterDepartment] = useState('all');

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/services');
      if (response.data && response.data.services) {
        const formatted = response.data.services.map(service => ({
          id: service.id,
          name: service.name,
          description: service.description,
          department: service.Department?.name || 'N/A',
          slaDays: service.sla_days || 0,
          basePrice: service.base_price || 0,
          status: service.is_active ? 'Active' : 'Inactive',
          totalRequests: 0,
          rating: 4.0
        }));
        setServices(formatted);
      } else {
        setServices([]);
      }
    } catch (error) {
      console.error('Error fetching services:', error);
      setServices([]);
    } finally {
      setLoading(false);
    }
  };

  const handleViewService = (id) => {
    const service = services.find(s => s.id === id);
    setSelectedService(service);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedService(null);
  };

  const getDepartmentIcon = (department) => {
    switch (department) {
      case 'Network and Data Center': return <NetworkIcon />;
      case 'Software': return <SoftwareIcon />;
      case 'Finance and Admin': return <FinanceIcon />;
      case 'Technical Support': return <SupportIcon />;
      default: return <NetworkIcon />;
    }
  };

  const getDepartmentColor = (department) => {
    switch (department) {
      case 'Network and Data Center': return 'primary';
      case 'Software': return 'secondary';
      case 'Finance and Admin': return 'success';
      case 'Technical Support': return 'warning';
      default: return 'default';
    }
  };

  const columns = [
    {
      field: 'name',
      headerName: 'Service',
      width: 250,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar sx={{ bgcolor: 'primary.light', fontSize: '1.2rem' }}>
            {params.row.icon}
          </Avatar>
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {params.value}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              {params.row.department}
            </Typography>
          </Box>
        </Box>
      ),
    },
    {
      field: 'description',
      headerName: 'Description',
      width: 300,
      renderCell: (params) => (
        <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.4 }}>
          {params.value}
        </Typography>
      ),
    },
    {
      field: 'department',
      headerName: 'Department',
      width: 180,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          icon={getDepartmentIcon(params.value)}
          color={getDepartmentColor(params.value)}
          variant="outlined"
        />
      ),
    },
    {
      field: 'basePrice',
      headerName: 'Price',
      width: 120,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <MoneyIcon fontSize="small" color="action" />
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            ${params.value.toLocaleString()}
          </Typography>
        </Box>
      ),
    },
    {
      field: 'slaDays',
      headerName: 'SLA',
      width: 100,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <ScheduleIcon fontSize="small" color="action" />
          <Typography variant="body2">
            {params.value} days
          </Typography>
        </Box>
      ),
    },
    {
      field: 'rating',
      headerName: 'Rating',
      width: 150,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Rating value={params.value} size="small" readOnly precision={0.5} />
          <Typography variant="body2">
            {params.value}
          </Typography>
        </Box>
      ),
    },
    { field: 'totalRequests', headerName: 'Requests', width: 100 },
    {
      field: 'status',
      headerName: 'Status',
      width: 100,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color={params.value === 'Active' ? 'success' : 'default'}
          icon={<ActiveIcon />}
        />
      ),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      type: 'actions',
      width: 120,
      getActions: (params) => [
        <GridActionsCellItem
          icon={<ViewIcon />}
          label="View"
          onClick={() => handleViewService(params.id)}
        />,
        userRole === 'Admin' && (
          <GridActionsCellItem
            icon={<EditIcon />}
            label="Edit"
            onClick={() => console.log('Edit', params.id)}
            showInMenu
          />
        ),
        userRole === 'Admin' && (
          <GridActionsCellItem
            icon={<DeleteIcon />}
            label="Delete"
            onClick={() => console.log('Delete', params.id)}
            showInMenu
          />
        ),
      ],
    },
  ];

  const filteredServices = services.filter(service =>
    filterDepartment === 'all' || service.department === filterDepartment
  );

  const stats = {
    total: services.length,
    network: services.filter(s => s.department === 'Network and Data Center').length,
    software: services.filter(s => s.department === 'Software').length,
    finance: services.filter(s => s.department === 'Finance and Admin').length,
    support: services.filter(s => s.department === 'Technical Support').length,
    totalRequests: services.reduce((sum, s) => sum + s.totalRequests, 0),
    averageRating: (services.reduce((sum, s) => sum + s.rating, 0) / services.length).toFixed(1),
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 1 }}>
            Services
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Browse and manage IT services offered by Galaxy ITT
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
            onClick={fetchServices}
          >
            Refresh
          </Button>
          {userRole === 'Admin' && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => console.log('Add service')}
            >
              Add Service
            </Button>
          )}
        </Box>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={6} sm={3}>
          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main' }}>
                {stats.total}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Total Services
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <NetworkIcon color="primary" />
                <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main' }}>
                  {stats.network}
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">
                Network Services
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <SoftwareIcon color="secondary" />
                <Typography variant="h4" sx={{ fontWeight: 700, color: 'secondary.main' }}>
                  {stats.software}
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">
                Software Services
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <StarIcon color="warning" />
                <Typography variant="h4" sx={{ fontWeight: 700, color: 'warning.main' }}>
                  {stats.averageRating}
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">
                Average Rating
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filter and Search */}
      <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Search Services"
              variant="outlined"
              InputProps={{
                startAdornment: (
                  <NetworkIcon color="action" sx={{ mr: 1 }} />
                ),
              }}
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              select
              label="Department"
              value={filterDepartment}
              onChange={(e) => setFilterDepartment(e.target.value)}
              variant="outlined"
            >
              <MenuItem value="all">All Departments</MenuItem>
              <MenuItem value="Network and Data Center">Network & Data Center</MenuItem>
              <MenuItem value="Software">Software</MenuItem>
              <MenuItem value="Finance and Admin">Finance & Admin</MenuItem>
              <MenuItem value="Technical Support">Technical Support</MenuItem>
            </TextField>
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              select
              label="Sort By"
              defaultValue="name"
              variant="outlined"
            >
              <MenuItem value="name">Name (A-Z)</MenuItem>
              <MenuItem value="price">Price (Low to High)</MenuItem>
              <MenuItem value="rating">Rating (High to Low)</MenuItem>
              <MenuItem value="requests">Most Requests</MenuItem>
            </TextField>
          </Grid>
        </Grid>
      </Paper>

      {/* Services Grid View */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {filteredServices.slice(0, 6).map((service) => (
          <Grid item xs={12} sm={6} md={4} key={service.id}>
            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 3 }}>
              <CardContent sx={{ flexGrow: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Avatar sx={{ bgcolor: 'primary.light', fontSize: '1.5rem', width: 50, height: 50 }}>
                    {service.icon}
                  </Avatar>
                  <Chip
                    label={service.department}
                    size="small"
                    icon={getDepartmentIcon(service.department)}
                    color={getDepartmentColor(service.department)}
                    variant="outlined"
                  />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                  {service.name}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2, height: 60, overflow: 'hidden' }}>
                  {service.description}
                </Typography>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <MoneyIcon fontSize="small" color="action" />
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                      ${service.basePrice.toLocaleString()}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <ScheduleIcon fontSize="small" color="action" />
                    <Typography variant="body2">
                      {service.slaDays} days SLA
                    </Typography>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Rating value={service.rating} size="small" readOnly precision={0.5} />
                    <Typography variant="body2">
                      ({service.rating})
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {service.totalRequests} requests
                  </Typography>
                </Box>
              </CardContent>
              <CardActions sx={{ p: 2, pt: 0 }}>
                <Button
                  size="small"
                  onClick={() => handleViewService(service.id)}
                  fullWidth
                >
                  View Details
                </Button>
                {(userRole === 'Customer' || userRole === 'Office User') && (
                  <Button
                    size="small"
                    variant="contained"
                    fullWidth
                    onClick={() => console.log('Request service', service.id)}
                  >
                    Request Service
                  </Button>
                )}
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Data Grid */}
      <Paper sx={{ height: 600, width: '100%', borderRadius: 3 }}>
        <DataGrid
          rows={filteredServices}
          columns={columns}
          loading={loading}
          pageSize={10}
          rowsPerPageOptions={[10, 25, 50]}
          checkboxSelection={userRole === 'Admin'}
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

      {/* Service Details Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Service Details
          </Typography>
        </DialogTitle>
        <DialogContent>
          {selectedService && (
            <Box sx={{ mt: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mb: 3 }}>
                <Avatar sx={{ width: 80, height: 80, bgcolor: 'primary.light', fontSize: '2rem' }}>
                  {selectedService.icon}
                </Avatar>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>
                    {selectedService.name}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 1 }}>
                    <Chip
                      label={selectedService.department}
                      icon={getDepartmentIcon(selectedService.department)}
                      color={getDepartmentColor(selectedService.department)}
                    />
                    <Chip
                      label={selectedService.status}
                      color={selectedService.status === 'Active' ? 'success' : 'default'}
                      size="small"
                    />
                  </Box>
                </Box>
              </Box>

              <Typography variant="body1" paragraph>
                {selectedService.description}
              </Typography>

              <Grid container spacing={3} sx={{ mb: 3 }}>
                <Grid item xs={12} sm={6}>
                  <Paper sx={{ p: 2, borderRadius: 2, bgcolor: '#f8f9fa' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                      <MoneyIcon color="primary" />
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        Pricing
                      </Typography>
                    </Box>
                    <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main' }}>
                      ${selectedService.basePrice.toLocaleString()}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Base price (may vary based on requirements)
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Paper sx={{ p: 2, borderRadius: 2, bgcolor: '#f8f9fa' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                      <ScheduleIcon color="primary" />
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        Service Level Agreement
                      </Typography>
                    </Box>
                    <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main' }}>
                      {selectedService.slaDays} days
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Standard delivery timeframe
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>

              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Total Requests
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    {selectedService.totalRequests}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Customer Rating
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Rating value={selectedService.rating} readOnly precision={0.5} />
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                      {selectedService.rating}/5
                    </Typography>
                  </Box>
                </Grid>
              </Grid>

              {(userRole === 'Customer' || userRole === 'Office User') && (
                <Box sx={{ mt: 3, pt: 3, borderTop: '1px solid #e0e0e0' }}>
                  <Button
                    variant="contained"
                    size="large"
                    fullWidth
                    onClick={() => console.log('Request this service')}
                  >
                    Request This Service
                  </Button>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Close</Button>
          {userRole === 'Admin' && (
            <Button variant="contained">Edit Service</Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Services;
