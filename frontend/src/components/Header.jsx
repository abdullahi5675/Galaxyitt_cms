import React, { useState, useEffect } from 'react';
import {
    AppBar,
    Toolbar,
    Typography,
    IconButton,
    Badge,
    Menu,
    MenuItem,
    List,
    ListItem,
    ListItemText,
    Divider,
    Box,
    Button,
} from '@mui/material';
import {
    Notifications as NotificationsIcon,
    Check as CheckIcon,
    Delete as DeleteIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { notificationService } from '../services/api';

const Header = ({ title, userRole }) => {
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [anchorEl, setAnchorEl] = useState(null);

    useEffect(() => {
        fetchNotifications();
        // Poll every 60 seconds
        const interval = setInterval(fetchNotifications, 60000);
        return () => clearInterval(interval);
    }, []);

    const fetchNotifications = async () => {
        try {
            const response = await notificationService.getNotifications();
            if (response.data && response.data.data) {
                setNotifications(response.data.data);
                const unread = response.data.data.filter(n => !n.is_read).length;
                setUnreadCount(unread);
            }
        } catch (error) {
            console.error('Error fetching notifications:', error);
        }
    };

    const handleMenuOpen = (event) => {
        setAnchorEl(event.currentTarget);
    };

    const handleMenuClose = () => {
        setAnchorEl(null);
    };

    const handleMarkAsRead = async (id) => {
        try {
            await notificationService.markAsRead(id);
            setNotifications(prev =>
                prev.map(n => (n.id === id ? { ...n, is_read: true } : n))
            );
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    };

    const handleMarkAllRead = async () => {
        try {
            await notificationService.markAllAsRead();
            setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
            setUnreadCount(0);
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    };

    const handleDelete = async (e, id) => {
        e.stopPropagation();
        try {
            await notificationService.deleteNotification(id);
            setNotifications(prev => prev.filter(n => n.id !== id));
            // Re-calc unread
            const current = notifications.find(n => n.id === id);
            if (current && !current.is_read) {
                setUnreadCount(prev => Math.max(0, prev - 1));
            }
        } catch (error) {
            console.error('Error deleting notification:', error);
        }
    };

    const handleNotificationClick = async (notification) => {
        if (!notification.is_read) {
            await handleMarkAsRead(notification.id);
        }

        // Navigate based on type/resource
        // Navigate based on type/resource and user role
        if (notification.related_resource_type === 'service_request') {
            const role = userRole || localStorage.getItem('userRole'); // Fallback to storage
            if (role === 'Department Head') {
                navigate('/department/requests');
            } else if (role === 'Staff/Engineer') {
                navigate('/staff/dashboard'); // Navigate to Staff Dashboard
            } else {
                navigate(`/service-requests?id=${notification.related_resource_id}`);
            }
        } else if (notification.related_resource_type === 'ticket') {
            navigate(`/tickets?id=${notification.related_resource_id}`);
        }

        handleMenuClose();
    };

    return (
        <AppBar position="sticky" color="default" elevation={1} sx={{ bgcolor: 'white' }}>
            <Toolbar>
                <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: 600, color: 'text.primary' }}>
                    {title || 'Galaxy ITT Portal'}
                </Typography>

                <IconButton
                    size="large"
                    color="inherit"
                    onClick={handleMenuOpen}
                >
                    <Badge badgeContent={unreadCount} color="error">
                        <NotificationsIcon />
                    </Badge>
                </IconButton>

                <Menu
                    anchorEl={anchorEl}
                    open={Boolean(anchorEl)}
                    onClose={handleMenuClose}
                    PaperProps={{
                        sx: { width: 360, maxHeight: 400 },
                    }}
                    transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                    anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                >
                    <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="subtitle1" fontWeight={600}>
                            Notifications
                        </Typography>
                        {unreadCount > 0 && (
                            <Button size="small" onClick={handleMarkAllRead}>
                                Mark all read
                            </Button>
                        )}
                    </Box>
                    <Divider />

                    <List sx={{ p: 0 }}>
                        {notifications.length === 0 ? (
                            <ListItem>
                                <ListItemText primary="No notifications" />
                            </ListItem>
                        ) : (
                            notifications.map((notification) => (
                                <React.Fragment key={notification.id}>
                                    <ListItem
                                        alignItems="flex-start"
                                        button
                                        onClick={() => handleNotificationClick(notification)}
                                        sx={{
                                            bgcolor: notification.is_read ? 'transparent' : 'action.hover',
                                        }}
                                        secondaryAction={
                                            <IconButton edge="end" size="small" onClick={(e) => handleDelete(e, notification.id)}>
                                                <DeleteIcon fontSize="small" />
                                            </IconButton>
                                        }
                                    >
                                        <ListItemText
                                            primary={notification.message}
                                            secondary={new Date(notification.created_at).toLocaleString()}
                                            primaryTypographyProps={{
                                                variant: 'body2',
                                                fontWeight: notification.is_read ? 400 : 600,
                                            }}
                                            secondaryTypographyProps={{
                                                variant: 'caption',
                                            }}
                                        />
                                    </ListItem>
                                    <Divider component="li" />
                                </React.Fragment>
                            ))
                        )}
                    </List>
                </Menu>
            </Toolbar>
        </AppBar>
    );
};

export default Header;
