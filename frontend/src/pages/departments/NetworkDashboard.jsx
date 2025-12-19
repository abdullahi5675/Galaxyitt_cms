import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Avatar,
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  Add as AddIcon,
  Visibility as ViewIcon,
  NetworkWifi as NetworkIcon,
  Speed as SpeedIcon,
  Security as SecurityIcon,
  Cloud as CloudIcon,
  Wifi as WifiIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
} from '@mui/icons-material';
import api from '../../services/api';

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

const NetworkDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [networkStats, setNetworkStats] = useState({
    totalStaff: 0,
    activeStaff: 0,
    inactiveStaff: 0,
    totalRequests: 0,
    assignedRequests: 0,
    pendingAssignment: 0,
  });

  const [recentActivities, setRecentActivities] = useState([]);

  useEffect(() => {
    fetchNetworkData();
  }, [location]);

  const fetchNetworkData = async () => {
    setLoading(true);
    try {
      // Fetch specifically from new department head endpoint
      const response = await api.get('/dashboard/department-head-stats?department=Network');

      if (response.data && response.data.success) {
        const { stats, recent_requests } = response.data;

        setNetworkStats(prev => ({
          ...prev,
          totalStaff: stats.total_staff,
          activeStaff: stats.active_staff,
          inactiveStaff: stats.inactive_staff,
          totalRequests: stats.total_requests,
          assignedRequests: stats.assigned_requests,
          pendingAssignment: stats.pending_assignment_requests,
        }));

        if (recent_requests) {
          const requests = recent_requests.map(req => ({
            id: req.id,
            title: req.title,
            client: req.Customer ? `${req.Customer.first_name} ${req.Customer.last_name}` : 'Unknown',
            priority: req.priority,
            status: req.status,
            date: new Date(req.created_at).toLocaleDateString(),
            assignedTo: req.AssignedTo ? `${req.AssignedTo.first_name} ${req.AssignedTo.last_name}` : 'Unassigned'
          }));
          setRecentActivities(requests);
        }
      }

    } catch (error) {
      console.error('Error fetching network data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Completed': return 'success';
      case 'In Progress': return 'warning';
      case 'Pending': return 'info';
      case 'Scheduled': return 'secondary';
      default: return 'default';
    }
  };



  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 1 }}>
            Network & Data Center Dashboard
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Monitor and manage network infrastructure and data center operations
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={fetchNetworkData}
          >
            Refresh
          </Button>
        </Box>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {/* Staff Stats */}
        <Grid item xs={12} sm={4}>
          <StatCard
            title="Total Staff"
            value={networkStats.totalStaff}
            icon={<NetworkIcon />}
            color="primary"
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <StatCard
            title="Active Staff"
            value={networkStats.activeStaff}
            icon={<TrendingUpIcon />}
            color="success"
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <StatCard
            title="Inactive Staff"
            value={networkStats.inactiveStaff}
            icon={<TrendingDownIcon />}
            color="error"
          />
        </Grid>

        {/* Request Stats */}
        <Grid item xs={12} sm={4}>
          <StatCard
            title="Total Requests"
            value={networkStats.totalRequests}
            icon={<CloudIcon />}
            color="info"
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <StatCard
            title="Assigned Requests"
            value={networkStats.assignedRequests}
            icon={<SpeedIcon />}
            color="warning"
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <StatCard
            title="Pending Assignment"
            value={networkStats.pendingAssignment}
            icon={<SecurityIcon />}
            color="secondary"
          />
        </Grid>
      </Grid>

      {/* Recent Requests */}
      <Paper sx={{ p: 3, mb: 4, borderRadius: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
          Recent Requests
        </Typography>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Title</TableCell>
                <TableCell>Client</TableCell>
                <TableCell>Priority</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Assigned To</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {recentActivities.map((request) => (
                <TableRow key={request.id}>
                  <TableCell sx={{ fontWeight: 600 }}>{request.title}</TableCell>
                  <TableCell>{request.client}</TableCell>
                  <TableCell>
                    <Chip
                      label={request.priority}
                      size="small"
                      color={request.priority === 'High' ? 'error' : request.priority === 'Medium' ? 'warning' : 'success'}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={request.status}
                      size="small"
                      color={getStatusColor(request.status)}
                    />
                  </TableCell>
                  <TableCell>{request.date}</TableCell>
                  <TableCell>{request.assignedTo}</TableCell>
                </TableRow>
              ))}
              {recentActivities.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center">No recent requests found</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
};

export default NetworkDashboard;
