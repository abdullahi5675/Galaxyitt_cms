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
  Add as AddIcon,
  People as PeopleIcon,
  CheckCircle as CheckIcon,
  Pending as PendingIcon,
  Cloud as CloudIcon,
  Assignment as AssignmentIcon,
  Refresh as RefreshIcon,
  Code as CodeIcon,
  TrendingUp as TrendingUpIcon,
  BugReport as BugIcon,
  Storage as DatabaseIcon,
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

const SoftwareDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [softwareStats, setSoftwareStats] = useState({
    totalStaff: 0,
    activeStaff: 0,
    inactiveStaff: 0,
    totalRequests: 0,
    assignedRequests: 0,
    pendingAssignment: 0,
  });

  const [activeProjects, setActiveProjects] = useState([]);

  useEffect(() => {
    fetchSoftwareData();
  }, [location]);


  const fetchSoftwareData = async () => {
    console.log('Fetching software data...');
    setLoading(true);
    try {
      const response = await api.get('/dashboard/department-head-stats?department=Software');

      if (response.data && response.data.success) {
        const { stats, recent_requests } = response.data;

        setSoftwareStats(prev => ({
          ...prev,
          totalStaff: stats.total_staff,
          activeStaff: stats.active_staff,
          inactiveStaff: stats.inactive_staff,
          totalRequests: stats.total_requests,
          assignedRequests: stats.assigned_requests,
          pendingAssignment: stats.pending_assignment_requests,
        }));

        if (recent_requests) {
          const projects = recent_requests.map(req => ({
            id: req.id,
            name: req.title,
            status: req.status || 'Planning',
            progress: req.status === 'Completed' ? 100 : 50,
            team: req.AssignedTo ? `${req.AssignedTo.first_name} ${req.AssignedTo.last_name}` : 'Unassigned',
            startDate: new Date(req.created_at).toLocaleDateString(),
            endDate: 'TBD',
            priority: req.priority,
            client: req.Customer ? `${req.Customer.first_name} ${req.Customer.last_name}` : 'Unknown'
          }));
          setActiveProjects(projects);
        }
      }

    } catch (error) {
      console.error('Error fetching software data:', error);
      setActiveProjects([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Development': return 'info';
      case 'Design': return 'secondary';
      case 'Testing': return 'warning';
      case 'Planning': return 'default';
      default: return 'primary';
    }
  };



  console.log('SoftwareDashboard Render:', { loading, stats: softwareStats });

  if (loading) {
    return <Typography sx={{ p: 4, textAlign: 'center' }}>Loading Dashboard...</Typography>;
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 1 }}>
            Software Development Dashboard
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Manage software projects, development, and deployment
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={fetchSoftwareData}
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
            value={softwareStats.totalStaff}
            icon={<PeopleIcon />}
            color="primary"
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <StatCard
            title="Active Staff"
            value={softwareStats.activeStaff}
            icon={<CheckIcon />}
            color="success"
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <StatCard
            title="Inactive Staff"
            value={softwareStats.inactiveStaff}
            icon={<PendingIcon />}
            color="error"
          />
        </Grid>

        {/* Request Stats */}
        <Grid item xs={12} sm={4}>
          <StatCard
            title="Total Requests"
            value={softwareStats.totalRequests}
            icon={<CloudIcon />}
            color="info"
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <StatCard
            title="Assigned Requests"
            value={softwareStats.assignedRequests}
            icon={<AssignmentIcon />}
            color="warning"
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <StatCard
            title="Pending Assignment"
            value={softwareStats.pendingAssignment}
            icon={<PendingIcon />}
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
              {activeProjects.map((project) => (
                <TableRow key={project.id}>
                  <TableCell sx={{ fontWeight: 600 }}>{project.name}</TableCell>
                  <TableCell>{project.client}</TableCell>
                  <TableCell>
                    <Chip
                      label={project.priority}
                      size="small"
                      color={project.priority === 'High' ? 'error' : project.priority === 'Medium' ? 'warning' : 'success'}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={project.status}
                      size="small"
                      color={getStatusColor(project.status)}
                    />
                  </TableCell>
                  <TableCell>{project.startDate}</TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <PeopleIcon fontSize="small" />
                      {project.team}
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
              {activeProjects.length === 0 && (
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

export default SoftwareDashboard;
