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
} from '@mui/material';
import {
    Assignment as AssignmentIcon,
    CheckCircle as CheckCircleIcon,
    PendingActions as PendingIcon,
    VideoLabel as MonitorIcon,
    Refresh as RefreshIcon,
} from '@mui/icons-material';

import api from '../../services/api';

const StaffDashboard = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [assignedStats, setStats] = useState({
        activeTasks: 0,
        pendingReviews: 0,
        completedToday: 0,
        priorityTasks: 0,
    });
    const [assignedTasks, setAssignedTasks] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchStaffData();
    }, [location]);

    const fetchStaffData = async () => {
        setLoading(true);
        try {
            const response = await api.get('/dashboard/staff-stats');

            if (response.data && response.data.success) {
                const { stats, recent_requests } = response.data;

                setStats({
                    activeTasks: stats.total_assigned_requests,
                    pendingReviews: stats.pending_review_requests,
                    completedTasks: stats.total_completed_requests,
                    priorityTasks: 0 // removed from reqs but keeping structure if needed or remove
                });

                if (recent_requests) {
                    setAssignedTasks(recent_requests);
                }
            }

        } catch (error) {
            console.error('Error fetching staff data:', error);
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status.toLowerCase()) {
            case 'completed': return 'success';
            case 'in progress': return 'warning';
            case 'pending': return 'info';
            default: return 'default';
        }
    };

    const StatCard = ({ title, value, icon, color }) => (
        <Card sx={{ height: '100%' }}>
            <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Avatar sx={{ bgcolor: `${color}.light`, color: `${color}.main` }}>
                        {icon}
                    </Avatar>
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
        return <LinearProgress />;
    }

    return (
        <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
                <Box>
                    <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 1 }}>
                        Staff Workspace
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                        Your assigned tasks and tickets.
                    </Typography>
                </Box>
                <Button
                    variant="outlined"
                    startIcon={<RefreshIcon />}
                    onClick={fetchStaffData}
                >
                    Refresh Data
                </Button>
            </Box>

            {/* Stats Grid */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} sm={6} md={4}>
                    <StatCard
                        title="Total Assigned Requests"
                        value={assignedStats.activeTasks}
                        icon={<MonitorIcon />}
                        color="primary"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                    <StatCard
                        title="Total Completed Requests"
                        value={assignedStats.completedTasks}
                        icon={<CheckCircleIcon />}
                        color="success"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                    <StatCard
                        title="Pending Review Request"
                        value={assignedStats.pendingReviews}
                        icon={<PendingIcon />}
                        color="warning"
                    />
                </Grid>
            </Grid>

            {/* Assigned Tasks List */}
            <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                    My Assigned Tasks
                </Typography>
                <List>
                    {assignedTasks.map((task, index) => (
                        <React.Fragment key={task.id}>
                            <ListItem
                                alignItems="flex-start"
                                secondaryAction={
                                    <Button variant="outlined" size="small" onClick={() => navigate(`/service-requests?id=${task.id}`)}>
                                        View Details
                                    </Button>
                                }
                            >
                                <ListItemAvatar>
                                    <Avatar sx={{ bgcolor: 'secondary.light' }}>
                                        <AssignmentIcon />
                                    </Avatar>
                                </ListItemAvatar>
                                <ListItemText
                                    primary={`#${task.tracking_id} - ${task.title}`}
                                    secondary={
                                        <>
                                            <Typography component="span" variant="body2" color="text.primary">
                                                {task.status} • {task.priority} Priority
                                            </Typography>
                                            <br />
                                            Assigned Action: Review and update
                                        </>
                                    }
                                />
                            </ListItem>
                            {index < assignedTasks.length - 1 && <Divider component="li" />}
                        </React.Fragment>
                    ))}
                    {assignedTasks.length === 0 && (
                        <Typography sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>
                            No tasks assigned to you currently.
                        </Typography>
                    )}
                </List>
            </Paper>
        </Box>
    );
};

export default StaffDashboard;
