import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Box,
    Paper,
    Typography,
    Grid,
    Chip,
    Button,
    Divider,
    TextField,
    MenuItem,
    Alert,
    CircularProgress
} from '@mui/material';
import { ArrowBack as ArrowBackIcon, Save as SaveIcon } from '@mui/icons-material';
import { ticketService, userService } from '../../services/api';

const TicketDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [ticket, setTicket] = useState(null);
    const [loading, setLoading] = useState(true);
    const [staffList, setStaffList] = useState([]);
    const [userRole, setUserRole] = useState(localStorage.getItem('userRole'));

    // Edit states
    const [status, setStatus] = useState('');
    const [resolution, setResolution] = useState('');
    const [assignedTo, setAssignedTo] = useState('');
    const [message, setMessage] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        fetchTicket();
    }, [id]);

    useEffect(() => {
        if (ticket && (userRole === 'Admin' || userRole === 'Department Head')) {
            fetchStaff();
        }
    }, [ticket, userRole]);

    const fetchTicket = async () => {
        setLoading(true);
        try {
            const response = await ticketService.getTicketById(id);
            if (response.data.success) {
                const t = response.data.ticket;
                setTicket(t);
                setStatus(t.status);
                setResolution(t.resolution || '');
                setAssignedTo(t.assigned_to || '');
            }
        } catch (error) {
            console.error('Error fetching ticket:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchStaff = async () => {
        try {
            // Filter staff by the ticket's department
            // If Admin, they can assign anyone, but good practice to stick to department or allow all if params omitted
            const params = { role: 'Staff/Engineer' };
            if (ticket && ticket.department_id) {
                params.department = ticket.department_id;
            }

            const response = await userService.getUsers(params);
            if (response.data.success) {
                setStaffList(response.data.users);
            }
        } catch (error) {
            console.error('Error fetching staff:', error);
        }
    };

    const handleStatusUpdate = async () => {
        try {
            await ticketService.updateTicketStatus(id, status);
            setSuccess('Status updated successfully');
            fetchTicket();
        } catch (error) {
            console.error('Update failed:', error);
        }
    };

    // Custom update function to handle resolution
    const handleUpdate = async () => {
        try {
            await ticketService.updateTicketStatus(id, { status, resolution });
            setSuccess('Status updated');
            fetchTicket();
        } catch (err) {
            console.error(err);
        }
    };

    const handleAssign = async () => {
        if (!assignedTo) return; // Prevent empty assignment
        try {
            await ticketService.assignTicket(id, assignedTo);
            setSuccess('Ticket assigned successfully');
            // Navigate back to list as requested
            setTimeout(() => navigate('/tickets'), 1000);
        } catch (error) {
            console.error('Assignment failed:', error);
        }
    };

    if (loading) return <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>;
    if (!ticket) return <Alert severity="error">Ticket not found</Alert>;

    const canManage = ['Admin', 'Department Head', 'Staff/Engineer'].includes(userRole);
    const canAssign = ['Admin', 'Department Head'].includes(userRole);

    return (
        <Box sx={{ p: 3 }}>
            <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/tickets')} sx={{ mb: 2 }}>
                Back to List
            </Button>

            {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

            <Grid container spacing={3}>
                {/* Ticket Info */}
                <Grid item xs={12} md={8}>
                    <Paper sx={{ p: 3, mb: 3 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                            <Typography variant="h5" fontWeight="bold">
                                {ticket.subject}
                            </Typography>
                            <Chip label={ticket.status} color={ticket.status === 'Open' ? 'info' : ticket.status === 'Resolved' ? 'success' : 'default'} />
                        </Box>
                        <Typography variant="subtitle2" color="textSecondary" gutterBottom>
                            Ticket #{ticket.ticket_number} • Created on {new Date(ticket.created_at).toLocaleString()}
                        </Typography>
                        <Divider sx={{ my: 2 }} />
                        <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                            {ticket.description}
                        </Typography>

                        {ticket.resolution && (
                            <Box sx={{ mt: 3, bgcolor: '#e8f5e9', p: 2, borderRadius: 1 }}>
                                <Typography variant="subtitle2" color="success.main">Resolution:</Typography>
                                <Typography variant="body2">{ticket.resolution}</Typography>
                            </Box>
                        )}
                    </Paper>

                    {/* Activity/Chat Placeholder */}
                    <Paper sx={{ p: 3 }}>
                        <Typography variant="h6" gutterBottom>Comments / Resolution</Typography>
                        {ticket.resolution ? (
                            <Box sx={{ bgcolor: '#e8f5e9', p: 2, borderRadius: 1 }}>
                                <Typography variant="subtitle2" color="success.main" gutterBottom>Resolution Note:</Typography>
                                <Typography variant="body2">{ticket.resolution}</Typography>
                            </Box>
                        ) : (
                            <Typography variant="body2" color="textSecondary">
                                No comments yet.
                            </Typography>
                        )}
                    </Paper>
                </Grid>

                {/* Sidebar Actions */}
                <Grid item xs={12} md={4}>
                    <Paper sx={{ p: 3 }}>
                        <Typography variant="h6" gutterBottom>Details</Typography>
                        <Box sx={{ mb: 2 }}>
                            <Typography variant="subtitle2">Department</Typography>
                            <Typography variant="body2">{ticket.Department?.name}</Typography>
                        </Box>
                        <Box sx={{ mb: 2 }}>
                            <Typography variant="subtitle2">Customer</Typography>
                            <Typography variant="body2">{ticket.Customer?.first_name} {ticket.Customer?.last_name}</Typography>
                            <Typography variant="caption">{ticket.Customer?.company_name}</Typography>
                        </Box>
                        <Box sx={{ mb: 2 }}>
                            <Typography variant="subtitle2">Assigned To</Typography>
                            <Typography variant="body2">
                                {ticket.AssignedTo ? `${ticket.AssignedTo.first_name} ${ticket.AssignedTo.last_name}` : 'Unassigned'}
                            </Typography>
                        </Box>

                        <Divider sx={{ my: 2 }} />

                        {/* Staff: Status Update */}
                        {userRole === 'Staff/Engineer' && (
                            <>
                                <Typography variant="h6" gutterBottom>Management</Typography>
                                <TextField
                                    select
                                    fullWidth
                                    label="Status"
                                    size="small"
                                    margin="dense"
                                    value={status}
                                    onChange={(e) => setStatus(e.target.value)}
                                >
                                    <MenuItem value="Open">Open</MenuItem>
                                    <MenuItem value="In Progress">In Progress</MenuItem>
                                    <MenuItem value="Resolved">Resolved</MenuItem>
                                    <MenuItem value="Closed">Closed</MenuItem>
                                </TextField>

                                {(status === 'Resolved' || status === 'Closed') && (
                                    <TextField
                                        fullWidth
                                        label="Resolution / Note"
                                        multiline
                                        rows={3}
                                        margin="normal"
                                        value={resolution}
                                        onChange={(e) => setResolution(e.target.value)}
                                        placeholder="Add a note about the resolution..."
                                    />
                                )}

                                <Button fullWidth variant="contained" sx={{ mt: 1, mb: 3 }} onClick={handleUpdate}>
                                    Update Status
                                </Button>
                            </>
                        )}

                        {/* Dept Head / Admin: Assign Ticket */}
                        {(userRole === 'Department Head' || userRole === 'Admin') && (
                            <>
                                <Typography variant="h6" gutterBottom>Assignment</Typography>
                                <TextField
                                    select
                                    fullWidth
                                    label="Assign Staff"
                                    size="small"
                                    margin="dense"
                                    value={assignedTo}
                                    onChange={(e) => setAssignedTo(e.target.value)}
                                >
                                    {staffList.map((staff) => (
                                        <MenuItem key={staff.id} value={staff.id}>
                                            {staff.first_name} {staff.last_name}
                                        </MenuItem>
                                    ))}
                                </TextField>
                                <Button fullWidth variant="outlined" sx={{ mt: 1 }} onClick={handleAssign}>
                                    Assign & Close
                                </Button>
                            </>
                        )}
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    );
};

export default TicketDetail;
