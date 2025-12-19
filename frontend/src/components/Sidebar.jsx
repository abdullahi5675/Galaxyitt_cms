import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  Divider,
  Toolbar,
  Typography,
  Box,
  Avatar,
  IconButton,
  Collapse,
  useTheme,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Assignment as AssignmentIcon,
  People as PeopleIcon,
  Business as BusinessIcon,
  Settings as SettingsIcon,
  Person as PersonIcon,
  Assessment as AssessmentIcon,
  Login as LoginIcon,
  ExpandLess,
  ExpandMore,
  NetworkWifi as NetworkIcon,
  Code as CodeIcon,
  AdminPanelSettings as AdminIcon,
  ChevronLeft,
  ChevronRight,
  AccountBalance as FinanceIcon,
  Build as TechIcon,
  ConfirmationNumber as TicketIcon,
} from '@mui/icons-material';

const drawerWidth = 280;

const Sidebar = ({ userRole, onLogout }) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [openDepartments, setOpenDepartments] = useState(false);
  const [openAdmin, setOpenAdmin] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const handleDepartmentClick = () => {
    setOpenDepartments(!openDepartments);
  };

  const handleAdminClick = () => {
    setOpenAdmin(!openAdmin);
  };

  const handleNavigation = (path) => {
    navigate(path);
  };

  const getNavItems = () => {
    const commonItems = [
      { text: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard' },
      { text: 'Service Requests', icon: <AssignmentIcon />, path: '/service-requests' },
      { text: 'Services', icon: <BusinessIcon />, path: '/services' },
    ];

    const adminCustomersItems = [
      { text: 'Customers', icon: <PeopleIcon />, path: '/customers' },
    ];

    const adminItems = [

      { text: 'Reports', icon: <AssessmentIcon />, path: '/reports' },
      { text: 'Profile', icon: <PersonIcon />, path: '/profile' },
      { text: 'Department Admins', icon: <AdminIcon />, path: '/admin-management' },
      { text: 'Support Tickets', icon: <TicketIcon />, path: '/tickets' },
    ];

    const departmentItems = [
      { text: 'Network & Data Center', icon: <NetworkIcon />, path: '/department/network' },
      { text: 'Software Department', icon: <CodeIcon />, path: '/department/software' },
    ];

    const adminDashboardItems = [
      { text: 'System Admin', icon: <AdminIcon />, path: '/admin' },
    ];

    switch (userRole) {
      case 'Admin':
        return [
          { text: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard' },
          ...adminItems
        ];
      case 'Department Head':
        return [
          { text: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard' },
          { text: 'Incoming Requests', icon: <AssignmentIcon />, path: '/department/requests' },
          { text: 'Staff Management', icon: <PeopleIcon />, path: '/staff-management' },
          { text: 'Incoming Tickets', icon: <TicketIcon />, path: '/tickets' },
          { text: 'Reports', icon: <AssessmentIcon />, path: '/reports' },
          { text: 'Profile', icon: <PersonIcon />, path: '/profile' }
        ];
      case 'Finance/Admin':
        // Finance role basically defunct or reduced to admin-like duties without specific finance dashboard
        return [...commonItems, ...adminCustomersItems, { text: 'Reports', icon: <AssessmentIcon />, path: '/reports' }, { text: 'Profile', icon: <PersonIcon />, path: '/profile' }];
      case 'Staff/Engineer':
        return [
          { text: 'Dashboard', icon: <DashboardIcon />, path: '/staff/dashboard' },
          { text: 'My Tasks', icon: <AssignmentIcon />, path: '/staff/tasks' },
          { text: 'My Tickets', icon: <TicketIcon />, path: '/tickets' },
          { text: 'Profile', icon: <PersonIcon />, path: '/profile' }
        ];
      case 'Office User':
        return [...commonItems, { text: 'Profile', icon: <PersonIcon />, path: '/profile' }];
      case 'Customer':
        return [
          { text: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard' },
          { text: 'My Requests', icon: <AssignmentIcon />, path: '/service-requests' },
          { text: 'Support Tickets', icon: <TicketIcon />, path: '/tickets' },
          { text: 'Profile', icon: <PersonIcon />, path: '/profile' },
        ];
      default:
        return commonItems;
    }
  };

  const navItems = getNavItems();

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: collapsed ? 72 : drawerWidth,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: collapsed ? 72 : drawerWidth,
          boxSizing: 'border-box',
          borderRight: '1px solid #e0e0e0',
          backgroundColor: '#ffffff',
          transition: theme.transitions.create('width', {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.leavingScreen,
          }),
          overflowX: 'hidden',
        },
      }}
    >
      <Toolbar sx={{ minHeight: '80px !important', borderBottom: '1px solid #e0e0e0' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', justifyContent: 'space-between' }}>
          {!collapsed && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: theme.palette.primary.main, width: 40, height: 40 }}>
                G
              </Avatar>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700, color: theme.palette.primary.main }}>
                  Galaxy ITT
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  Customer Management System
                </Typography>
              </Box>
            </Box>
          )}

          <IconButton onClick={() => setCollapsed(!collapsed)} sx={{ ml: collapsed ? 0 : 'auto' }}>
            {collapsed ? <ChevronRight /> : <ChevronLeft />}
          </IconButton>
        </Box>
      </Toolbar>

      <Box sx={{ overflow: 'auto', height: 'calc(100vh - 80px)', p: 2 }}>
        <List>
          {navItems.map((item) => (
            <ListItem key={item.text} disablePadding sx={{ mb: 1 }}>
              <ListItemButton
                selected={isActive(item.path)}
                onClick={() => handleNavigation(item.path)}
                sx={{
                  borderRadius: 2,
                  '&.Mui-selected': {
                    backgroundColor: `${theme.palette.primary.main}15`,
                    '&:hover': {
                      backgroundColor: `${theme.palette.primary.main}25`,
                    },
                  },
                  '&:hover': {
                    backgroundColor: `${theme.palette.primary.main}10`,
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 46, color: isActive(item.path) ? theme.palette.primary.main : 'inherit' }}>
                  {item.icon}
                </ListItemIcon>
                {!collapsed && (
                  <ListItemText
                    primary={item.text}
                    primaryTypographyProps={{
                      fontWeight: isActive(item.path) ? 600 : 400,
                      color: isActive(item.path) ? theme.palette.primary.main : 'inherit',
                    }}
                  />
                )}
              </ListItemButton>
            </ListItem>
          ))}

          <Divider sx={{ my: 2 }} />





          <Divider sx={{ my: 2 }} />

          {/* Logout Button */}
          <ListItem disablePadding>
            <ListItemButton onClick={onLogout}>
              <ListItemIcon>
                <LoginIcon />
              </ListItemIcon>
              {!collapsed && <ListItemText primary="Logout" />}
            </ListItemButton>
          </ListItem>
        </List>
      </Box>

      {!collapsed && (
        <Box sx={{ p: 2, borderTop: '1px solid #e0e0e0', bgcolor: '#fafafa' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar sx={{ width: 40, height: 40 }}>
              {userRole?.charAt(0) || 'U'}
            </Avatar>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {userRole || 'User'}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Galaxy ITT
              </Typography>
            </Box>
          </Box>
        </Box>
      )}
    </Drawer>
  );
};

export default Sidebar;
