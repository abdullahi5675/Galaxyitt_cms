import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Paper,
  Stack,
  Divider,
} from '@mui/material';
import {
  Login as LoginIcon,
  PersonAdd as RegisterIcon,
  Security as SecurityIcon,
  SpeedSharp as SpeedIcon,
  SupportAgent as SupportIcon,
  Cloud as CloudIcon,
  Headset as HeadsetIcon,
  AnalyticsSharp as AnalyticsIcon,
} from '@mui/icons-material';

const Landing = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: <SecurityIcon sx={{ fontSize: 40, color: 'primary.main' }} />,
      title: 'Enterprise Security',
      description: 'Bank-level security with encryption and compliance standards',
    },
    {
      icon: <SpeedIcon sx={{ fontSize: 40, color: 'info.main' }} />,
      title: 'Fast & Reliable',
      description: '99.9% uptime guarantee with 24/7 monitoring',
    },
    {
      icon: <SupportIcon sx={{ fontSize: 40, color: 'success.main' }} />,
      title: 'Expert Support',
      description: 'Dedicated support team ready to help anytime',
    },
    {
      icon: <CloudIcon sx={{ fontSize: 40, color: 'warning.main' }} />,
      title: 'Cloud Infrastructure',
      description: 'Scalable cloud-based solutions for your business',
    },
    {
      icon: <HeadsetIcon sx={{ fontSize: 40, color: 'error.main' }} />,
      title: '24/7 Availability',
      description: 'Round-the-clock customer support and monitoring',
    },
    {
      icon: <AnalyticsIcon sx={{ fontSize: 40, color: 'secondary.main' }} />,
      title: 'Advanced Analytics',
      description: 'Real-time insights and comprehensive reporting',
    },
  ];

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#f5f7fa' }}>
      {/* Navigation Bar */}
      <Paper elevation={0} sx={{ backgroundColor: 'white', borderBottom: '1px solid #e0e0e0', position: 'sticky', top: 0, zIndex: 100 }}>
        <Container maxWidth="lg">
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <img
                src="/galaxyitt_logo.png"
                alt="Galaxy ITT Logo"
                style={{ height: 50, objectFit: 'contain' }}
              />
              <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main' }}>
                Galaxy ITT
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button
                variant="outlined"
                startIcon={<LoginIcon />}
                onClick={() => navigate('/login')}
              >
                Sign In
              </Button>
              <Button
                variant="contained"
                startIcon={<RegisterIcon />}
                onClick={() => navigate('/register')}
              >
                Register
              </Button>
            </Box>
          </Box>
        </Container>
      </Paper>

      {/* Hero Section */}
      <Box
        sx={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          py: 8,
          textAlign: 'center',
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12}>
              <Stack spacing={3} alignItems="center">
                <Typography variant="h3" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                  Manage Your IT Services Efficiently
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 400, opacity: 0.9, lineHeight: 1.5 }}>
                  Galaxy ITT provides comprehensive IT service management solutions for enterprises. Handle service requests, manage tickets, and streamline operations all in one place.
                </Typography>
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
                  <Button
                    variant="contained"
                    size="large"
                    sx={{ backgroundColor: 'white', color: 'primary.main', fontWeight: 600 }}
                    onClick={() => navigate('/register')}
                  >
                    Get Started as Customer
                  </Button>
                  <Button
                    variant="outlined"
                    size="large"
                    sx={{ borderColor: 'white', color: 'white', fontWeight: 600 }}
                    onClick={() => navigate('/login')}
                  >
                    Existing Users Sign In
                  </Button>
                </Box>
              </Stack>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Features Section */}
      <Box sx={{ py: 8, backgroundColor: 'white' }}>
        <Container maxWidth="lg">
          <Box sx={{ textAlign: 'center', mb: 6 }}>
            <Typography variant="h4" sx={{ fontWeight: 700, mb: 2 }}>
              Why Choose Galaxy ITT?
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 600, mx: 'auto' }}>
              We provide industry-leading solutions for IT service management with focus on reliability, security, and customer support.
            </Typography>
          </Box>

          <Grid container spacing={3}>
            {features.map((feature, index) => (
              <Grid item xs={12} sm={6} md={4} key={index}>
                <Card sx={{ height: '100%', textAlign: 'center', borderRadius: 3, transition: 'transform 0.3s', '&:hover': { transform: 'translateY(-5px)' } }}>
                  <CardContent sx={{ py: 4 }}>
                    <Box sx={{ mb: 2 }}>
                      {React.cloneElement(feature.icon, { sx: { fontSize: 40, color: 'primary.main' } })}
                    </Box>
                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                      {feature.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {feature.description}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* How It Works Section */}
      <Box sx={{ py: 8, backgroundColor: '#f5f7fa' }}>
        <Container maxWidth="lg">
          <Box sx={{ textAlign: 'center', mb: 6 }}>
            <Typography variant="h4" sx={{ fontWeight: 700, mb: 2 }}>
              How It Works
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 600, mx: 'auto' }}>
              Simple steps to get started with Galaxy ITT
            </Typography>
          </Box>

          <Grid container spacing={3}>
            {[
              { step: '1', title: 'Create Account', desc: 'Register as a customer or get invited by an admin' },
              { step: '2', title: 'Submit Requests', desc: 'Create service requests and support tickets easily' },
              { step: '3', title: 'Track Progress', desc: 'Monitor your requests in real-time' },
              { step: '4', title: 'Get Support', desc: 'Receive expert assistance from our team' },
            ].map((item, index) => (
              <Grid item xs={12} sm={6} md={3} key={index}>
                <Card sx={{ textAlign: 'center', borderRadius: 3, backgroundColor: 'white' }}>
                  <CardContent sx={{ py: 4 }}>
                    <Box
                      sx={{
                        width: 50,
                        height: 50,
                        backgroundColor: 'primary.main',
                        color: 'white',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.5rem',
                        fontWeight: 700,
                        mx: 'auto',
                        mb: 2,
                      }}
                    >
                      {item.step}
                    </Box>
                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                      {item.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {item.desc}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* CTA Section */}
      <Box sx={{ py: 8, backgroundColor: 'primary.main', color: 'white', textAlign: 'center' }}>
        <Container maxWidth="lg">
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 3 }}>
            Ready to Get Started?
          </Typography>
          <Typography variant="body1" sx={{ mb: 4, opacity: 0.9, maxWidth: 500, mx: 'auto' }}>
            Join hundreds of companies using Galaxy ITT for their IT service management needs.
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              size="large"
              sx={{ backgroundColor: 'white', color: 'primary.main', fontWeight: 600 }}
              onClick={() => navigate('/register')}
            >
              Register Now
            </Button>
            <Button
              variant="outlined"
              size="large"
              sx={{ borderColor: 'white', color: 'white', fontWeight: 600 }}
              onClick={() => navigate('/login')}
            >
              Sign In
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Footer */}
      <Box sx={{ backgroundColor: '#1a237e', color: 'white', py: 4 }}>
        <Container maxWidth="lg">
          <Grid container spacing={4} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={3}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                About Galaxy ITT
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Leading provider of IT service management solutions since 2024.
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Quick Links
              </Typography>
              <Stack spacing={1}>
                <Typography variant="body2" sx={{ cursor: 'pointer', '&:hover': { color: 'white' } }} color="text.secondary">
                  Home
                </Typography>
                <Typography variant="body2" sx={{ cursor: 'pointer', '&:hover': { color: 'white' } }} color="text.secondary">
                  Services
                </Typography>
                <Typography variant="body2" sx={{ cursor: 'pointer', '&:hover': { color: 'white' } }} color="text.secondary">
                  Support
                </Typography>
              </Stack>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Support
              </Typography>
              <Stack spacing={1}>
                <Typography variant="body2" color="text.secondary">
                  Email: support@galaxyitt.com
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Phone: +1 (555) 100-0100
                </Typography>
              </Stack>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Legal
              </Typography>
              <Stack spacing={1}>
                <Typography variant="body2" sx={{ cursor: 'pointer', '&:hover': { color: 'white' } }} color="text.secondary">
                  Privacy Policy
                </Typography>
                <Typography variant="body2" sx={{ cursor: 'pointer', '&:hover': { color: 'white' } }} color="text.secondary">
                  Terms of Service
                </Typography>
              </Stack>
            </Grid>
          </Grid>
          <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)', my: 3 }} />
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              © 2025 Galaxy ITT. All rights reserved.
            </Typography>
          </Box>
        </Container>
      </Box>
    </Box>
  );
};

export default Landing;
