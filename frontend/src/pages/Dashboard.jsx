import React, { useState, useEffect } from 'react';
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
  SupportAgent as SupportIcon,
  TrendingUp as TrendingUpIcon,
  People as PeopleIcon,
  Business as BusinessIcon,
  Refresh as RefreshIcon,
  ArrowForward as ArrowForwardIcon,
  Warning as WarningIcon,
  Notifications as NotificationsIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const Dashboard = ({ userRole }) => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalRequests: 0,
    pendingRequests: 0,
    completedRequests: 0,
    openTickets: 0,
    activeCustomers: 0,
    totalServices: 0,
  });
  const [recentRequests, setRecentRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Fetch stats from API
      const statsResponse = await api.get('/service-requests/stats/overview');
      const customersResponse = await api.get('/customers');
      const servicesResponse = await api.get('/services');
      const ticketsResponse = await api.get('/tickets');

      // Update stats
      setStats({
        totalRequests: statsResponse.data?.total || 0,
        pendingRequests: statsResponse.data?.pending || 0,
        completedRequests: statsResponse.data?.completed || 0,
        openTickets: ticketsResponse.data?.tickets?.length || 0,
        activeCustomers: customersResponse.data?.customers?.length || 0,
        totalServices: servicesResponse.data?.services?.length || 0,
      });

      // Fetch recent service requests (not tickets)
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
            Welcome back, {userRole}!
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Here's what's happening with your service requests today.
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
            title="Pending"
            value={stats.pendingRequests}
            icon={<PendingIcon />}
            color="warning"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard
            title="Completed"
            value={stats.completedRequests}
            icon={<CheckCircleIcon />}
            color="success"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard
            title="Open Tickets"
            value={stats.openTickets}
            icon={<SupportIcon />}
            color="info"
            onClick={() => navigate('/tickets')}
          />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Recent Requests */}
        <Grid item xs={12} md={8}>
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
                            {request.service}
                          </Typography>
                          <br />
                          <Typography component="span" variant="caption" color="text.secondary">
                            Submitted on {request.date}
                          </Typography>
                        </>
                      }
                    />
                  </ListItem>
                  {index < recentRequests.length - 1 && <Divider variant="inset" component="li" />}
                </React.Fragment>
              ))}
            </List>
          </Paper>
        </Grid>

        {/* Quick Actions - Hide for Customer role */}
        {userRole !== 'Customer' && (
          <Grid item xs={12} md={4}>
            <Paper sx={{ p: 3, borderRadius: 3, height: '100%' }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                Quick Actions
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Button
                  variant="contained"
                  fullWidth
                  startIcon={<AssignmentIcon />}
                  onClick={() => navigate('/service-requests?new=true')}
                  sx={{ justifyContent: 'flex-start', py: 1.5 }}
                >
                  Create New Request
                </Button>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={<SupportIcon />}
                  onClick={() => navigate('/tickets?new=true')}
                  sx={{ justifyContent: 'flex-start', py: 1.5 }}
                >
                  Open Support Ticket
                </Button>
              </Box>

              <Divider sx={{ my: 3 }} />

              {/* Notifications */}
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Recent Notifications
                </Typography>
                <List dense>
                  <ListItem sx={{ px: 0 }}>
                    <ListItemAvatar>
                      <Avatar sx={{ width: 32, height: 32, bgcolor: 'success.light' }}>
                        <CheckCircleIcon fontSize="small" />
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary="Request #REQ-2023-003 completed"
                      secondary="2 hours ago"
                    />
                  </ListItem>
                  <ListItem sx={{ px: 0 }}>
                    <ListItemAvatar>
                      <Avatar sx={{ width: 32, height: 32, bgcolor: 'warning.light' }}>
                        <WarningIcon fontSize="small" />
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary="High priority ticket assigned"
                      secondary="5 hours ago"
                    />
                  </ListItem>
                </List>
              </Box>
            </Paper>
          </Grid>
        )}
      </Grid>
    </Box>
  );
};

export default Dashboard;
