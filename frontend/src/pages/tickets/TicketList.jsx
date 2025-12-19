import React, { useState, useEffect } from 'react';
import {
    Box,
    Button,
    Paper,
    Typography,
    Chip,
    IconButton,
    Tooltip,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    MenuItem,
    Alert,
    CircularProgress
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import {
    Add as AddIcon,
    Visibility as VisibilityIcon,
    Refresh as RefreshIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { ticketService, departmentService } from '../../services/api';

const TicketList = () => {
    const navigate = useNavigate();
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [openCreate, setOpenCreate] = useState(false);
    const [departments, setDepartments] = useState([]);
    const [newTicket, setNewTicket] = useState({
        subject: '',
        description: '',
        department_id: '',
        priority: 'Medium'
    });
    const [createError, setCreateError] = useState('');

    const fetchTickets = async () => {
        setLoading(true);
        try {
            const response = await ticketService.getTickets();
            if (response.data.success) {
                setTickets(response.data.tickets);
            }
        } catch (error) {
            console.error('Error fetching tickets:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchDepartments = async () => {
        try {
            const response = await departmentService.getDepartments();
            if (response.data.success) {
                setDepartments(response.data.departments);
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
        }
    };

    useEffect(() => {
        fetchTickets();
        fetchDepartments();
    }, []);

    const handleCreateSubmit = async () => {
        if (!newTicket.subject || !newTicket.description || !newTicket.department_id) {
            setCreateError('Please fill in all required fields');
            return;
        }

        try {
            await ticketService.createTicket(newTicket);
            setOpenCreate(false);
            setNewTicket({ subject: '', description: '', department_id: '', priority: 'Medium' });
            fetchTickets();
        } catch (error) {
            setCreateError('Failed to create ticket');
            console.error(error);
        }
    };

    const userRole = localStorage.getItem('userRole') || 'Customer'; // Default to Customer if not found

    const columns = [
        { field: 'ticket_number', headerName: 'Ticket #', width: 140 },
        { field: 'subject', headerName: 'Subject', flex: 1 },
        // Show Customer Name for Staff, Dept Head, Admin
        ...((['Staff/Engineer', 'Department Head', 'Admin'].includes(userRole)) ? [{
            field: 'Customer',
            headerName: 'Customer',
            width: 150,
            valueGetter: (value, row) => `${row.Customer?.first_name || ''} ${row.Customer?.last_name || ''}`
        }] : []),
        {
            field: 'Department',
            headerName: 'Department',
            width: 150,
            valueGetter: (value, row) => row?.Department?.name || 'N/A'
        },
        {
            field: 'status',
            headerName: 'Status',
            width: 120,
            renderCell: (params) => {
                const colors = {
                    Open: 'info',
                    'In Progress': 'warning',
                    Resolved: 'success',
                    Closed: 'default'
                };
                return <Chip label={params.value} color={colors[params.value] || 'default'} size="small" />;
            }
        },
        {
            field: 'priority',
            headerName: 'Priority',
            width: 120,
            renderCell: (params) => {
                const colors = {
                    Low: 'success',
                    Medium: 'info',
                    High: 'warning',
                    Critical: 'error'
                };
                return <Chip label={params.value} color={colors[params.value] || 'default'} variant="outlined" size="small" />;
            }
        },
        {
            field: 'created_at',
            headerName: 'Date',
            width: 140,
            valueFormatter: (value) => value ? new Date(value).toLocaleDateString() : 'N/A'
        },
        {
            field: 'actions',
            headerName: 'Actions',
            width: 80,
            renderCell: (params) => (
                <Tooltip title="View Details">
                    <IconButton onClick={() => navigate(`/tickets/${params.row.id}`)} color="primary">
                        <VisibilityIcon />
                    </IconButton>
                </Tooltip>
            )
        }
    ];

    return (
        <Box sx={{ height: '100%', width: '100%', p: 2 }}>
            <Paper sx={{ p: 3, mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h5" fontWeight="bold" color="primary">
                    {userRole === 'Department Head' ? 'Incoming Tickets' : userRole === 'Staff/Engineer' ? 'My Tickets' : 'Support Tickets'}
                </Typography>
                <Box>
                    <Button startIcon={<RefreshIcon />} onClick={fetchTickets} sx={{ mr: 2 }}>
                        Refresh
                    </Button>
                    {/* Only Customers (and maybe Admin) can create new tickets from here */}
                    {(userRole === 'Customer' || userRole === 'Admin') && (
                        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpenCreate(true)}>
                            New Ticket
                        </Button>
                    )}
                </Box>
            </Paper>

            <Paper sx={{ height: 500, width: '100%' }}>
                <DataGrid
                    rows={tickets}
                    columns={columns}
                    pageSize={10}
                    rowsPerPageOptions={[10, 25, 50]}
                    loading={loading}
                    disableSelectionOnClick
                    getRowId={(row) => row.id}
                />
            </Paper>

            {/* Create Ticket Dialog */}
            <Dialog open={openCreate} onClose={() => setOpenCreate(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Create New Ticket</DialogTitle>
                <DialogContent dividers>
                    {createError && <Alert severity="error" sx={{ mb: 2 }}>{createError}</Alert>}
                    <TextField
                        fullWidth
                        label="Subject"
                        margin="normal"
                        required
                        value={newTicket.subject}
                        onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })}
                    />
                    <TextField
                        select
                        fullWidth
                        label="Department"
                        margin="normal"
                        required
                        value={newTicket.department_id}
                        onChange={(e) => setNewTicket({ ...newTicket, department_id: e.target.value })}
                    >
                        {departments.map((dept) => (
                            <MenuItem key={dept.id} value={dept.id}>
                                {dept.name}
                            </MenuItem>
                        ))}
                    </TextField>
                    <TextField
                        select
                        fullWidth
                        label="Priority"
                        margin="normal"
                        value={newTicket.priority}
                        onChange={(e) => setNewTicket({ ...newTicket, priority: e.target.value })}
                    >
                        <MenuItem value="Low">Low</MenuItem>
                        <MenuItem value="Medium">Medium</MenuItem>
                        <MenuItem value="High">High</MenuItem>
                        <MenuItem value="Critical">Critical</MenuItem>
                    </TextField>
                    <TextField
                        fullWidth
                        label="Description"
                        margin="normal"
                        required
                        multiline
                        rows={4}
                        value={newTicket.description}
                        onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenCreate(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleCreateSubmit}>Submit</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default TicketList;
