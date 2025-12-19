import React, { useState, useEffect } from 'react';
import {
    Box,
    Paper,
    Typography,
    Button,
    TextField,
    Grid,
    Avatar,
    Chip,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    LinearProgress,
    Card,
    CardContent,
    List,
    ListItem,
    ListItemText,
    ListItemAvatar,
    Divider,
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
    Email as EmailIcon,
    Phone as PhoneIcon,
    Business as BusinessIcon,
    Refresh as RefreshIcon,
    FilterList as FilterIcon,
    CheckCircle as ActiveIcon,
    Cancel as InactiveIcon,
} from '@mui/icons-material';
import api from '../../services/api';

const Customers = ({ userRole }) => {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [openDialog, setOpenDialog] = useState(false);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchCustomers();
    }, []);

    const fetchCustomers = async () => {
        setLoading(true);
        try {
            const response = await api.get('/api/customers');
            if (response.data && response.data.customers) {
                const formattedCustomers = response.data.customers.map(customer => ({
                    id: customer.id,
                    name: `${customer.first_name} ${customer.last_name}`,
                    email: customer.email,
                    phone: customer.phone || 'N/A',
                    company: customer.company_name || 'N/A',
                    status: customer.is_active ? 'Active' : 'Inactive',
                    joinDate: new Date(customer.created_at).toLocaleDateString(),
                    totalSpent: 0
                }));
                setCustomers(formattedCustomers);
            } else {
                setCustomers([]);
            }
        } catch (error) {
            console.error('Error fetching customers:', error);
            setCustomers([]);
        } finally {
            setLoading(false);
        }
    };

    const handleViewCustomer = (id) => {
        const customer = customers.find(c => c.id === id);
        setSelectedCustomer(customer);
        setOpenDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenDialog(false);
        setSelectedCustomer(null);
    };

    const handleCreateCustomer = () => {
        // Navigate to create customer form
        console.log('Create new customer');
    };

    const columns = [
        {
            field: 'name',
            headerName: 'Customer',
            width: 200,
            renderCell: (params) => (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar sx={{ bgcolor: 'primary.main' }}>
                        {params.value.charAt(0)}
                    </Avatar>
                    <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {params.value}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            {params.row.company}
                        </Typography>
                    </Box>
                </Box>
            ),
        },
        {
            field: 'email',
            headerName: 'Email',
            width: 200,
            renderCell: (params) => (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <EmailIcon fontSize="small" color="action" />
                    <Typography variant="body2">{params.value}</Typography>
                </Box>
            ),
        },
        {
            field: 'phone',
            headerName: 'Phone',
            width: 150,
            renderCell: (params) => (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <PhoneIcon fontSize="small" color="action" />
                    <Typography variant="body2">{params.value}</Typography>
                </Box>
            ),
        },
        {
            field: 'status',
            headerName: 'Status',
            width: 120,
            renderCell: (params) => (
                <Chip
                    label={params.value}
                    size="small"
                    color={params.value === 'Active' ? 'success' : 'default'}
                    icon={params.value === 'Active' ? <ActiveIcon /> : <InactiveIcon />}
                />
            ),
        },
        { field: 'joinDate', headerName: 'Join Date', width: 120 },
        { field: 'totalRequests', headerName: 'Total Requests', width: 130 },
        { field: 'activeServices', headerName: 'Active Services', width: 130 },
        { field: 'accountOfficer', headerName: 'Account Officer', width: 150 },
        {
            field: 'actions',
            headerName: 'Actions',
            type: 'actions',
            width: 120,
            getActions: (params) => {
                const actions = [
                    <GridActionsCellItem
                        key="view"
                        icon={<ViewIcon />}
                        label="View"
                        onClick={() => handleViewCustomer(params.id)}
                    />,
                ];

                if (userRole === 'Admin' || userRole === 'Office User') {
                    actions.push(
                        <GridActionsCellItem
                            key="edit"
                            icon={<EditIcon />}
                            label="Edit"
                            onClick={() => console.log('Edit', params.id)}
                            showInMenu
                        />
                    );
                }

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

    const filteredCustomers = customers.filter(customer =>
        customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const stats = {
        total: customers.length,
        active: customers.filter(c => c.status === 'Active').length,
        inactive: customers.filter(c => c.status === 'Inactive').length,
        totalRequests: customers.reduce((sum, c) => sum + c.totalRequests, 0),
        activeServices: customers.reduce((sum, c) => sum + c.activeServices, 0),
    };

    return (
        <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
                <Box>
                    <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 1 }}>
                        Customers
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                        Manage customer accounts and information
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
                        onClick={fetchCustomers}
                    >
                        Refresh
                    </Button>
                    {(userRole === 'Admin' || userRole === 'Office User') && (
                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={handleCreateCustomer}
                        >
                            New Customer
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
                                Total Customers
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={6} sm={3}>
                    <Card sx={{ borderRadius: 3 }}>
                        <CardContent>
                            <Typography variant="h4" sx={{ fontWeight: 700, color: 'success.main' }}>
                                {stats.active}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Active Customers
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={6} sm={3}>
                    <Card sx={{ borderRadius: 3 }}>
                        <CardContent>
                            <Typography variant="h4" sx={{ fontWeight: 700, color: 'warning.main' }}>
                                {stats.totalRequests}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Total Requests
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={6} sm={3}>
                    <Card sx={{ borderRadius: 3 }}>
                        <CardContent>
                            <Typography variant="h4" sx={{ fontWeight: 700, color: 'info.main' }}>
                                {stats.activeServices}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Active Services
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            {/* Search and Filter */}
            <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
                <Grid container spacing={3}>
                    <Grid item xs={12} md={6}>
                        <TextField
                            fullWidth
                            label="Search Customers"
                            variant="outlined"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            InputProps={{
                                startAdornment: (
                                    <BusinessIcon color="action" sx={{ mr: 1 }} />
                                ),
                            }}
                        />
                    </Grid>
                    <Grid item xs={12} md={3}>
                        <TextField
                            fullWidth
                            select
                            label="Status"
                            defaultValue="all"
                            variant="outlined"
                        >
                            <MenuItem value="all">All Status</MenuItem>
                            <MenuItem value="active">Active</MenuItem>
                            <MenuItem value="inactive">Inactive</MenuItem>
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
                            <MenuItem value="company">Company</MenuItem>
                            <MenuItem value="joinDate">Join Date</MenuItem>
                            <MenuItem value="requests">Total Requests</MenuItem>
                        </TextField>
                    </Grid>
                </Grid>
            </Paper>

            {/* Recent Customers */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} md={8}>
                    {/* Data Grid */}
                    <Paper sx={{ height: 600, width: '100%', borderRadius: 3 }}>
                        <DataGrid
                            rows={filteredCustomers}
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
                </Grid>

                <Grid item xs={12} md={4}>
                    <Paper sx={{ p: 3, borderRadius: 3, height: '100%' }}>
                        <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                            Recent Activity
                        </Typography>
                        <List>
                            {customers.slice(0, 5).map((customer, index) => (
                                <React.Fragment key={customer.id}>
                                    <ListItem sx={{ px: 0 }}>
                                        <ListItemAvatar>
                                            <Avatar sx={{ bgcolor: 'primary.light' }}>
                                                {customer.name.charAt(0)}
                                            </Avatar>
                                        </ListItemAvatar>
                                        <ListItemText
                                            primary={
                                                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                                    {customer.name}
                                                </Typography>
                                            }
                                            secondary={
                                                <>
                                                    <Typography variant="caption" color="text.secondary">
                                                        {customer.company}
                                                    </Typography>
                                                    <br />
                                                    <Typography variant="caption" color="text.secondary">
                                                        {customer.totalRequests} requests
                                                    </Typography>
                                                </>
                                            }
                                        />
                                        <Chip
                                            label={customer.status}
                                            size="small"
                                            color={customer.status === 'Active' ? 'success' : 'default'}
                                        />
                                    </ListItem>
                                    {index < 4 && <Divider sx={{ my: 1 }} />}
                                </React.Fragment>
                            ))}
                        </List>
                    </Paper>
                </Grid>
            </Grid>

            {/* Customer Details Dialog */}
            <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
                <DialogTitle>
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        Customer Details
                    </Typography>
                </DialogTitle>
                <DialogContent>
                    {selectedCustomer && (
                        <Box sx={{ mt: 2 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mb: 3 }}>
                                <Avatar sx={{ width: 80, height: 80, bgcolor: 'primary.main', fontSize: '2rem' }}>
                                    {selectedCustomer.name.charAt(0)}
                                </Avatar>
                                <Box>
                                    <Typography variant="h5" sx={{ fontWeight: 700 }}>
                                        {selectedCustomer.name}
                                    </Typography>
                                    <Typography variant="body1" color="text.secondary">
                                        {selectedCustomer.company}
                                    </Typography>
                                    <Chip
                                        label={selectedCustomer.status}
                                        color={selectedCustomer.status === 'Active' ? 'success' : 'default'}
                                        sx={{ mt: 1 }}
                                    />
                                </Box>
                            </Box>

                            <Grid container spacing={2}>
                                <Grid item xs={12} sm={6}>
                                    <Typography variant="subtitle2" color="text.secondary">
                                        Email
                                    </Typography>
                                    <Typography variant="body1" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <EmailIcon fontSize="small" />
                                        {selectedCustomer.email}
                                    </Typography>
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <Typography variant="subtitle2" color="text.secondary">
                                        Phone
                                    </Typography>
                                    <Typography variant="body1" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <PhoneIcon fontSize="small" />
                                        {selectedCustomer.phone}
                                    </Typography>
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <Typography variant="subtitle2" color="text.secondary">
                                        Tax ID
                                    </Typography>
                                    <Typography variant="body1">
                                        {selectedCustomer.taxId}
                                    </Typography>
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <Typography variant="subtitle2" color="text.secondary">
                                        Join Date
                                    </Typography>
                                    <Typography variant="body1">
                                        {selectedCustomer.joinDate}
                                    </Typography>
                                </Grid>
                                <Grid item xs={12}>
                                    <Typography variant="subtitle2" color="text.secondary">
                                        Address
                                    </Typography>
                                    <Typography variant="body1">
                                        {selectedCustomer.address}
                                    </Typography>
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <Typography variant="subtitle2" color="text.secondary">
                                        Total Requests
                                    </Typography>
                                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                        {selectedCustomer.totalRequests}
                                    </Typography>
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <Typography variant="subtitle2" color="text.secondary">
                                        Active Services
                                    </Typography>
                                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                        {selectedCustomer.activeServices}
                                    </Typography>
                                </Grid>
                                <Grid item xs={12}>
                                    <Typography variant="subtitle2" color="text.secondary">
                                        Account Officer
                                    </Typography>
                                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                                        {selectedCustomer.accountOfficer}
                                    </Typography>
                                </Grid>
                            </Grid>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDialog}>Close</Button>
                    {(userRole === 'Admin' || userRole === 'Office User') && (
                        <Button variant="contained">Edit Customer</Button>
                    )}
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default Customers;
