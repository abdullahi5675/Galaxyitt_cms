import React, { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Chip,
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    CircularProgress,
    TextField,
    Alert
} from '@mui/material';
import {
    CheckCircle as CheckCircleIcon,
    Visibility as VisibilityIcon,
    Assignment as AssignmentIcon
} from '@mui/icons-material';
import api from '../../services/api';

const StaffAssignments = () => {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [openDialog, setOpenDialog] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [completionNotes, setCompletionNotes] = useState('');

    useEffect(() => {
        fetchAssignedRequests();
    }, []);

    const fetchAssignedRequests = async () => {
        setLoading(true);
        try {
            // Get current user ID from localStorage
            const userStr = localStorage.getItem('user');
            let userId = null;
            if (userStr) {
                try {
                    const user = JSON.parse(userStr);
                    userId = user.id;
                } catch (e) {
                    console.error('Error parsing user', e);
                }
            }

            if (!userId) {
                setErrorMessage('Could not identify current user.');
                setLoading(false);
                return;
            }

            console.log('Fetching requests for staff ID:', userId);
            const response = await api.get('/service-requests', {
                params: { assigned_to: userId }
            });

            if (response.data && response.data.serviceRequests) {
                setRequests(response.data.serviceRequests);
            } else {
                setRequests([]);
            }
        } catch (error) {
            console.error('Error fetching requests:', error);
            setErrorMessage(error.response?.data?.error || 'Failed to load assigned requests.');
        } finally {
            setLoading(false);
        }
    };

    const handleViewDetails = (request) => {
        setSelectedRequest(request);
        setCompletionNotes('');
        setOpenDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenDialog(false);
        setSelectedRequest(null);
    };

    const handleMarkComplete = async () => {
        if (!selectedRequest) return;

        try {
            setLoading(true);
            await api.put(`/service-requests/${selectedRequest.id}`, {
                status: 'Completed',
                comments: completionNotes || 'Marked as completed by staff.'
            });
            setSuccessMessage('Request marked as completed successfully!');
            setOpenDialog(false);
            fetchAssignedRequests(); // Refresh list
            setTimeout(() => setSuccessMessage(''), 5000);
        } catch (error) {
            console.error('Error completing request:', error);
            setErrorMessage(error.response?.data?.error || 'Failed to mark request as complete.');
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'Completed': return 'success';
            case 'In Progress': return 'info';
            case 'Pending': return 'warning';
            case 'Submitted': return 'default';
            case 'Cancelled': return 'error';
            default: return 'default';
        }
    };

    return (
        <Box>
            <Box sx={{ mb: 4 }}>
                <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 1 }}>
                    My Assigned Tasks
                </Typography>
                <Typography variant="body2" color="text.secondary">
                    Manage and track your assigned service requests
                </Typography>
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

            <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
                <Table>
                    <TableHead sx={{ backgroundColor: 'primary.light' }}>
                        <TableRow>
                            <TableCell sx={{ fontWeight: 700 }}>ID</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Title</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Customer</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Date Assigned</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Priority</TableCell>
                            <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {requests.length > 0 ? (
                            requests.map((request) => (
                                <TableRow key={request.id} hover>
                                    <TableCell>{request.tracking_id}</TableCell>
                                    <TableCell>{request.title}</TableCell>
                                    <TableCell>{request.Customer ? `${request.Customer.first_name} ${request.Customer.last_name}` : 'N/A'}</TableCell>
                                    <TableCell>{new Date(request.created_at).toLocaleDateString()}</TableCell>
                                    <TableCell>
                                        <Chip
                                            label={request.status}
                                            color={getStatusColor(request.status)}
                                            size="small"
                                            variant="filled"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            label={request.priority || 'Medium'}
                                            color={request.priority === 'High' ? 'error' : request.priority === 'Low' ? 'success' : 'warning'}
                                            size="small"
                                            variant="outlined"
                                        />
                                    </TableCell>
                                    <TableCell align="right">
                                        <Button
                                            variant="outlined"
                                            size="small"
                                            startIcon={<VisibilityIcon />}
                                            onClick={() => handleViewDetails(request)}
                                        >
                                            View
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={7} align="center" sx={{ py: 3 }}>
                                    <Typography variant="body1" color="textSecondary">
                                        No active tasks assigned to you.
                                    </Typography>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* Details Dialog */}
            <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
                {selectedRequest && (
                    <>
                        <DialogTitle>
                            {selectedRequest.title}
                            <Typography variant="subtitle2" color="textSecondary">
                                #{selectedRequest.tracking_id}
                            </Typography>
                        </DialogTitle>
                        <DialogContent dividers>
                            <Box sx={{ mb: 3 }}>
                                <Typography variant="subtitle1" fontWeight="bold">Description</Typography>
                                <Typography variant="body1" sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>
                                    {selectedRequest.description}
                                </Typography>
                            </Box>

                            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mb: 3 }}>
                                <Paper variant="outlined" sx={{ p: 2 }}>
                                    <Typography variant="subtitle2" color="textSecondary">Customer Info</Typography>
                                    <Typography variant="body2" sx={{ mt: 1 }}>
                                        Name: {selectedRequest.Customer?.first_name} {selectedRequest.Customer?.last_name}<br />
                                        Email: {selectedRequest.Customer?.email}<br />
                                        Company: {selectedRequest.Customer?.company_name || 'N/A'}
                                    </Typography>
                                </Paper>
                                <Paper variant="outlined" sx={{ p: 2 }}>
                                    <Typography variant="subtitle2" color="textSecondary">Service Info</Typography>
                                    <Typography variant="body2" sx={{ mt: 1 }}>
                                        Service: {selectedRequest.Service?.name || 'N/A'}<br />
                                        Department: {selectedRequest.Department?.name || 'N/A'}<br />
                                        Current Status: {selectedRequest.status}
                                    </Typography>
                                </Paper>
                            </Box>

                            {selectedRequest.status !== 'Completed' && selectedRequest.status !== 'Cancelled' && (
                                <Box>
                                    <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 1 }}>
                                        Completion Notes
                                    </Typography>
                                    <TextField
                                        fullWidth
                                        multiline
                                        rows={3}
                                        placeholder="Enter details about the resolution or work done..."
                                        value={completionNotes}
                                        onChange={(e) => setCompletionNotes(e.target.value)}
                                    />
                                </Box>
                            )}
                        </DialogContent>
                        <DialogActions sx={{ p: 2 }}>
                            <Button onClick={handleCloseDialog}>Close</Button>
                            {selectedRequest.status !== 'Completed' && selectedRequest.status !== 'Cancelled' && (
                                <Button
                                    variant="contained"
                                    color="success"
                                    onClick={handleMarkComplete}
                                    startIcon={<CheckCircleIcon />}
                                    disabled={loading}
                                >
                                    Mark as Complete
                                </Button>
                            )}
                        </DialogActions>
                    </>
                )}
            </Dialog>
        </Box>
    );
};

export default StaffAssignments;
