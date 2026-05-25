import { Navigate, useLocation } from 'react-router-dom';
import { useUserStore } from '../stores/user';

interface AuthGuardProps {
  children: React.ReactNode;
}

/**
 * 路由守卫：未登录用户重定向到登录页
 */
const AuthGuard: React.FC<AuthGuardProps> = ({ children }) => {
  const token = useUserStore((state) => state.token);
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
};

export default AuthGuard;
