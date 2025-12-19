import React, { useState, useEffect } from 'react';
import {
    Box,
    Paper,
    Typography,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Chip,
    IconButton,
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Grid,
    Link,
    Tooltip
} from '@mui/material';
import {
    Visibility as ViewIcon,
    CheckCircle as ApproveIcon,
    Cancel as RejectIcon,
    Description as FileIcon,
    AssignmentInd as AssignIcon,
    Refresh as RefreshIcon
} from '@mui/icons-material';
import api from '../../services/api';

const DepartmentRequests = () => {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [staffList, setStaffList] = useState([]);

    // Dialog States
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [viewDialogOpen, setViewDialogOpen] = useState(false);
    const [approveDialogOpen, setApproveDialogOpen] = useState(false);
    const [rejectDialogOpen, setRejectDialogOpen] = useState(false);

    // Form States
    const [selectedStaff, setSelectedStaff] = useState('');
    const [rejectReason, setRejectReason] = useState('');
    const [actionLoading, setActionLoading] = useState(false);

    useEffect(() => {
        fetchRequests();
        fetchStaff();
    }, []);

    const fetchRequests = async () => {
        setLoading(true);
        try {
            // Fetch requests for the logged-in user's department
            // The backend should filter by the user's department if they are a Dept Head
            const response = await api.get('/service-requests');
            if (response.data && response.data.serviceRequests) {
                setRequests(response.data.serviceRequests);
            }
        } catch (error) {
            console.error('Error fetching requests:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchStaff = async () => {
        try {
            // Get current user's department ID
            const userStr = localStorage.getItem('user');
            let deptId = null;
            if (userStr) {
                const user = JSON.parse(userStr);
                deptId = user.department_id;
            }

            // Fetch staff members for assignment (filtered by role and department)
            const response = await api.get('/users', {
                params: {
                    role: 'Staff/Engineer',
                    department: deptId
                }
            });

            if (response.data && response.data.users) {
                setStaffList(response.data.users);
            }
        } catch (error) {
            console.error('Error fetching staff:', error);
        }
    };

    const handleView = (request) => {
        setSelectedRequest(request);
        setViewDialogOpen(true);
    };

    const handleApproveClick = (request) => {
        setSelectedRequest(request);
        setSelectedStaff(''); // Reset staff selection
        setApproveDialogOpen(true);
    };

    const handleRejectClick = (request) => {
        setSelectedRequest(request);
        setRejectReason('');
        setRejectDialogOpen(true);
    };

    const confirmApprove = async () => {
        setActionLoading(true);
        try {
            // If staff is selected, assign. Else just approve.
            if (selectedStaff) {
                await api.put(`/service-requests/${selectedRequest.id}/assign`, {
                    assigned_to: selectedStaff
                });
            } else {
                await api.put(`/service-requests/${selectedRequest.id}/status`, {
                    status: 'Approved',
                    comments: 'Request approved by Department Head'
                });
            }
            setApproveDialogOpen(false);
            fetchRequests(); // Refresh list
        } catch (error) {
            console.error('Error approving request:', error);
            alert('Failed to approve request: ' + (error.response?.data?.message || error.message));
        } finally {
            setActionLoading(false);
        }
    };

    const confirmReject = async () => {
        if (!rejectReason.trim()) {
            alert('Please provide a reason for rejection.');
            return;
        }
        setActionLoading(true);
        try {
            await api.put(`/service-requests/${selectedRequest.id}/status`, {
                status: 'Rejected',
                comments: rejectReason
            });
            setRejectDialogOpen(false);
            fetchRequests();
        } catch (error) {
            console.error('Error rejecting request:', error);
            alert('Failed to reject request: ' + (error.response?.data?.message || error.message));
        } finally {
            setActionLoading(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'Completed': return 'success';
            case 'In Progress': return 'warning';
            case 'Pending': return 'info';
            case 'Rejected': return 'error';
            case 'Approved': return 'primary';
            default: return 'default';
        }
    };

    return (
        <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                    Incoming Requests
                </Typography>
                <Button
                    variant="outlined"
                    startIcon={<RefreshIcon />}
                    onClick={fetchRequests}
                >
                    Refresh
                </Button>
            </Box>

            <Paper sx={{ borderRadius: 3, overflow: 'hidden' }}>
                <TableContainer>
                    <Table>
                        <TableHead sx={{ bgcolor: 'background.default' }}>
                            <TableRow>
                                <TableCell>Tracking ID</TableCell>
                                <TableCell>Title</TableCell>
                                <TableCell>Customer</TableCell>
                                <TableCell>Date</TableCell>
                                <TableCell>Details</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {requests.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                                        <Typography color="text.secondary">No requests found.</Typography>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                requests.map((req) => (
                                    <TableRow key={req.id} hover>
                                        <TableCell sx={{ fontWeight: 600 }}>{req.tracking_id}</TableCell>
                                        <TableCell>{req.title}</TableCell>
                                        <TableCell>
                                            {req.Customer ? `${req.Customer.first_name} ${req.Customer.last_name}` : 'Unknown'}
                                            <Typography variant="caption" display="block" color="text.secondary">
                                                {req.Customer?.company_name}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>{new Date(req.created_at).toLocaleDateString()}</TableCell>
                                        <TableCell>
                                            <Box sx={{ display: 'flex', gap: 1 }}>
                                                {req.is_site_survey_needed && (
                                                    <Tooltip title="Site Survey Needed">
                                                        <Chip label="Survey" size="small" color="warning" variant="outlined" />
                                                    </Tooltip>
                                                )}
                                                {req.documents && req.documents !== '[]' && (
                                                    <Tooltip title="Has Documents">
                                                        <Chip icon={<FileIcon />} label="Docs" size="small" color="info" variant="outlined" />
                                                    </Tooltip>
                                                )}
                                            </Box>
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={req.status}
                                                color={getStatusColor(req.status)}
                                                size="small"
                                                sx={{ fontWeight: 500 }}
                                            />
                                        </TableCell>
                                        <TableCell align="right">
                                            <Tooltip title="View Details">
                                                <IconButton size="small" color="info" onClick={() => handleView(req)}>
                                                    <ViewIcon />
                                                </IconButton>
                                            </Tooltip>
                                            {req.status === 'Submitted' || req.status === 'Pending' ? (
                                                <>
                                                    <Tooltip title="Approve & Assign">
                                                        <IconButton size="small" color="success" onClick={() => handleApproveClick(req)}>
                                                            <ApproveIcon />
                                                        </IconButton>
                                                    </Tooltip>
                                                    <Tooltip title="Reject">
                                                        <IconButton size="small" color="error" onClick={() => handleRejectClick(req)}>
                                                            <RejectIcon />
                                                        </IconButton>
                                                    </Tooltip>
                                                </>
                                            ) : null}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>

            {/* View Dialog */}
            <Dialog open={viewDialogOpen} onClose={() => setViewDialogOpen(false)} maxWidth="md" fullWidth>
                <DialogTitle>Request Details</DialogTitle>
                <DialogContent dividers>
                    {selectedRequest && (
                        <Grid container spacing={2}>
                            <Grid item xs={12} sm={6}>
                                <Typography variant="subtitle2" color="text.secondary">Detailed Description</Typography>
                                <Typography variant="body1" paragraph>{selectedRequest.description}</Typography>

                                <Typography variant="subtitle2" color="text.secondary">Service Type</Typography>
                                <Typography variant="body1" paragraph>{selectedRequest.Service?.name}</Typography>

                                <Typography variant="subtitle2" color="text.secondary">Priority</Typography>
                                <Typography variant="body1" paragraph>{selectedRequest.priority}</Typography>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <Paper variant="outlined" sx={{ p: 2, bgcolor: '#f9f9f9' }}>
                                    <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 600 }}> Requirements</Typography>

                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                                        <Typography variant="body2">Site Survey Required:</Typography>
                                        <Chip
                                            label={selectedRequest.is_site_survey_needed ? "YES" : "NO"}
                                            color={selectedRequest.is_site_survey_needed ? "warning" : "default"}
                                            size="small"
                                        />
                                    </Box>

                                    <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>Site Survey Needed?</Typography>
                                    <Chip
                                        label={selectedRequest.is_site_survey_needed ? "YES" : "NO"}
                                        color={selectedRequest.is_site_survey_needed ? "error" : "default"}
                                        variant={selectedRequest.is_site_survey_needed ? "filled" : "outlined"}
                                    />

                                    <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>Documents</Typography>
                                    {selectedRequest.documents && selectedRequest.documents !== '[]' ? (
                                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                            {(() => {
                                                try {
                                                    const docs = typeof selectedRequest.documents === 'string'
                                                        ? JSON.parse(selectedRequest.documents)
                                                        : selectedRequest.documents;

                                                    if (!Array.isArray(docs)) {
                                                        console.error('Documents is not an array:', docs);
                                                        return <Typography variant="caption" color="error">Invalid document format</Typography>;
                                                    }

                                                    return docs.map((doc, index) => {
                                                        const safePath = doc.path || '';
                                                        return (
                                                            <Button
                                                                key={index}
                                                                startIcon={<FileIcon />}
                                                                size="small"
                                                                href={`http://localhost:5000${safePath.startsWith('/') || safePath.startsWith('\\') ? '' : '/'}${safePath.replace(/\\/g, '/')}`}
                                                                target="_blank"
                                                                disabled={!doc.path}
                                                                sx={{ justifyContent: 'flex-start' }}
                                                            >
                                                                {doc.name || `Document ${index + 1}`}
                                                            </Button>
                                                        );
                                                    });
                                                } catch (e) {
                                                    console.error('Document parsing error:', e, selectedRequest.documents);
                                                    return <Typography variant="caption" color="error">Error: {e.message}</Typography>;
                                                }
                                            })()}
                                        </Box>
                                    ) : (
                                        <Typography variant="body2" color="text.secondary">No documents attached.</Typography>
                                    )}
                                </Paper>
                            </Grid>
                        </Grid>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
                </DialogActions>
            </Dialog>

            {/* Approve/Assign Dialog */}
            <Dialog open={approveDialogOpen} onClose={() => setApproveDialogOpen(false)}>
                <DialogTitle>Approve & Assign Request</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" color="text.secondary" paragraph>
                        You are about to approve this request. You can optionally assign a staff member now.
                    </Typography>
                    <FormControl fullWidth sx={{ mt: 2 }}>
                        <InputLabel>Assign Staff (Optional)</InputLabel>
                        <Select
                            value={selectedStaff}
                            label="Assign Staff (Optional)"
                            onChange={(e) => setSelectedStaff(e.target.value)}
                        >
                            <MenuItem value="">
                                <em>None (Just Approve)</em>
                            </MenuItem>
                            {staffList.map((staff) => (
                                <MenuItem key={staff.id} value={staff.id}>
                                    {staff.first_name} {staff.last_name}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setApproveDialogOpen(false)}>Cancel</Button>
                    <Button
                        onClick={confirmApprove}
                        variant="contained"
                        color="success"
                        disabled={actionLoading}
                        startIcon={<ApproveIcon />}
                    >
                        {selectedStaff ? 'Approve & Assign' : 'Approve Only'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Reject Dialog */}
            <Dialog open={rejectDialogOpen} onClose={() => setRejectDialogOpen(false)}>
                <DialogTitle>Reject Request</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" color="error" paragraph>
                        Please provide a reason for rejecting this request. This will be sent to the customer.
                    </Typography>
                    <TextField
                        autoFocus
                        margin="dense"
                        label="Rejection Reason"
                        fullWidth
                        multiline
                        rows={4}
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        required
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
                    <Button
                        onClick={confirmReject}
                        variant="contained"
                        color="error"
                        disabled={actionLoading || !rejectReason.trim()}
                    >
                        Reject Request
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default DepartmentRequests;
