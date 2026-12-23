import React from 'react';
import type { AuthUser } from '../types/campus';
import { PortalLoginPage } from './PortalLoginPage';

interface AdminLoginPageProps {
  currentUser: AuthUser | null;
  onAuthenticated: (user: AuthUser) => void;
  onBackHome: () => void;
  onLogoutCurrentUser: () => Promise<void>;
  onGoOwnDashboard: (role: AuthUser['role']) => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({
  currentUser,
  onAuthenticated,
  onBackHome,
  onLogoutCurrentUser,
  onGoOwnDashboard,
}) => {
  return (
    <PortalLoginPage
      portal="admin"
      currentUser={currentUser}
      onAuthenticated={onAuthenticated}
      onSwitchPortal={() => {}}
      onBackHome={onBackHome}
      onLogoutCurrentUser={onLogoutCurrentUser}
      onGoOwnDashboard={onGoOwnDashboard}
    />
  );
};
