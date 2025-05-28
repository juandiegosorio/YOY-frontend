import React from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';

// Google OAuth2 configuration
const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// Initialize Google OAuth Provider
export const GoogleAuthProvider = ({ children }: { children: React.ReactNode }) => {
  if (!googleClientId) {
    console.error('Google Client ID is not defined');
    return <>{children}</>;
  }

  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      {children}
    </GoogleOAuthProvider>
  );
};

// Export the client ID for use in components
export const getGoogleClientId = () => googleClientId; 