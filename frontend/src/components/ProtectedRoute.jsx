import { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { UserContext } from '../context/DataContext';

export default function ProtectedRoute({ children }) {
  const { currentUser, loading } = useContext(UserContext);

  if (loading) return null;

  if (!currentUser) return <Navigate to="/" replace />;

  return children;
}
