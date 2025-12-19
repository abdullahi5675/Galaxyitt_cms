import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Grid,
    Paper,
    Typography,
    Box,
    Card,
    CardContent,
    LinearProgress,
    Button,
    Chip,
    Avatar,
    List,
    ListItem,
    ListItemText,
    ListItemAvatar,
    Divider,
    IconButton,
} from '@mui/material';
import {
    Assignment as AssignmentIcon,
    CheckCircle as CheckCircleIcon,
    PendingActions as PendingIcon,
    ArrowForward as ArrowForwardIcon,
    Refresh as RefreshIcon,
} from '@mui/icons-material';

import api from '../../services/api';

const CustomerDashboard = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [stats, setStats] = useState({
        totalRequests: 0,
        pendingRequests: 0,
        completedRequests: 0,
        rejectedRequests: 0,
    });
    const [recentRequests, setRecentRequests] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDashboardData();
    }, [location]);

    const fetchDashboardData = async () => {
        setLoading(true);
        try {
            // Fetch stats from API
            const statsResponse = await api.get('/service-requests/stats/overview');

            // Update stats
            if (statsResponse.data && statsResponse.data.stats) {
                const { stats } = statsResponse.data;
                setStats({
                    totalRequests: stats.total || 0,
                    pendingRequests: (stats.pending || 0) + (stats.submitted || 0) + (stats.in_progress || 0),
                    completedRequests: stats.completed || 0,
                    rejectedRequests: stats.rejected || 0,
                });
            }

            // Fetch recent service requests (Own requests only)
            const requestsResponse = await api.get('/service-requests?limit=5');
            if (requestsResponse.data && requestsResponse.data.serviceRequests) {
                const recent = requestsResponse.data.serviceRequests.slice(0, 5).map(request => ({
                    id: request.id,
                    trackingId: request.tracking_id,
                    title: request.title,
                    service: request.Service?.name || 'N/A',
                    status: request.status,
                    priority: request.priority,
                    date: new Date(request.created_at).toLocaleDateString()
                }));
                setRecentRequests(recent);
            }
        } catch (error) {
            console.error('Error fetching dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status.toLowerCase()) {
            case 'completed': return 'success';
            case 'in progress': return 'warning';
            case 'pending': return 'info';
            case 'submitted': return 'primary';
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

    const StatCard = ({ title, value, icon, color, onClick }) => (
        <Card
            sx={{
                height: '100%',
                cursor: onClick ? 'pointer' : 'default',
                transition: 'transform 0.2s',
                '&:hover': onClick ? { transform: 'translateY(-4px)' } : {},
            }}
            onClick={onClick}
        >
            <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Avatar sx={{ bgcolor: `${color}.light`, color: `${color}.main` }}>
                        {icon}
                    </Avatar>
                    <IconButton size="small">
                        <ArrowForwardIcon />
                    </IconButton>
                </Box>
                <Typography variant="h4" component="div" sx={{ fontWeight: 700 }}>
                    {value}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                    {title}
                </Typography>
            </CardContent>
        </Card>
    );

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
                <Box>
                    <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 1 }}>
                        My Dashboard
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                        Track your service requests.
                    </Typography>
                </Box>
                <Button
                    variant="outlined"
                    startIcon={<RefreshIcon />}
                    onClick={fetchDashboardData}
                >
                    Refresh
                </Button>
            </Box>

            {/* Stats Grid */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} sm={6} md={4}>
                    <StatCard
                        title="Total Requests"
                        value={stats.totalRequests}
                        icon={<AssignmentIcon />}
                        color="primary"
                        onClick={() => navigate('/service-requests')}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                    <StatCard
                        title="Pending Actions"
                        value={stats.pendingRequests}
                        icon={<PendingIcon />}
                        color="warning"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Completed"
                        value={stats.completedRequests}
                        icon={<CheckCircleIcon />}
                        color="success"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Rejected"
                        value={stats.rejectedRequests}
                        icon={<PendingIcon />} // Using PendingIcon temporarily or find a better one like ErrorIcon/CancelIcon if imported
                        color="error"
                    />
                </Grid>
            </Grid>

            <Grid container spacing={3}>
                {/* Recent Requests - Full Width since Quick Actions Removed */}
                <Grid item xs={12}>
                    <Paper sx={{ p: 3, borderRadius: 3 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                            <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                Recent Service Requests
                            </Typography>
                            <Button
                                size="small"
                                endIcon={<ArrowForwardIcon />}
                                onClick={() => navigate('/service-requests')}
                            >
                                View All
                            </Button>
                        </Box>
                        <List sx={{ width: '100%' }}>
                            {recentRequests.map((request, index) => (
                                <React.Fragment key={request.id}>
                                    <ListItem
                                        alignItems="flex-start"
                                        secondaryAction={
                                            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                                                <Chip
                                                    label={request.status}
                                                    size="small"
                                                    color={getStatusColor(request.status)}
                                                    sx={{ mb: 1 }}
                                                />
                                                <Chip
                                                    label={request.priority}
                                                    size="small"
                                                    variant="outlined"
                                                    color={getPriorityColor(request.priority)}
                                                />
                                            </Box>
                                        }
                                        sx={{ py: 2 }}
                                    >
                                        <ListItemAvatar>
                                            <Avatar sx={{ bgcolor: 'primary.light' }}>
                                                <AssignmentIcon />
                                            </Avatar>
                                        </ListItemAvatar>
                                        <ListItemText
                                            primary={
                                                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                                                    {request.trackingId}
                                                </Typography>
                                            }
                                            secondary={
                                                <>
                                                    <Typography component="span" variant="body2" color="text.primary">
                                                        {request.title}
                                                    </Typography>
                                                    <br />
                                                    <Typography component="span" variant="caption" color="text.secondary">
                                                        {request.service} • Submitted on {request.date}
                                                    </Typography>
                                                </>
                                            }
                                        />
                                    </ListItem>
                                    {index < recentRequests.length - 1 && <Divider variant="inset" component="li" />}
                                </React.Fragment>
                            ))}
                            {recentRequests.length === 0 && (
                                <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
                                    No requests found. Create a new request to get started.
                                </Typography>
                            )}
                        </List>
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    );
};

export default CustomerDashboard;
