//==================================================================================================================
//    React & Third-Party Imports
//==================================================================================================================
import { useEffect } from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

//==================================================================================================================
//    Local Imports
//==================================================================================================================
import { AppRoutes } from './routes/AppRoutes';
import { ToastProvider } from './context/ToastContext.jsx';
import { fetchProfile } from './services/authService';
import { logout, setUserProfile } from './store/slices/authSlice';

//==================================================================================================================
//    Main App Component
//==================================================================================================================
function App() {
  const dispatch = useDispatch();
  const { isAuthenticated, token, is_super_admin } = useSelector((state) => state.auth);

  // Hydrate full tenant user details into Redux on page reload when only accessToken is in localStorage
  useEffect(() => {
    if (!isAuthenticated || !token || is_super_admin) return;

    let isMounted = true;
    fetchProfile()
      .then((profile) => {
        if (isMounted && profile) {
          dispatch(setUserProfile(profile));
        }
      })
      .catch((error) => {
        if (isMounted && error?.status === 401) {
          dispatch(logout());
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, token, is_super_admin, dispatch]);

  return (
    <ToastProvider>
      <Router>
        <div className="w-full min-h-screen">
          <AppRoutes />
        </div>
      </Router>
    </ToastProvider>
  );
}

//==================================================================================================================
//    Default Export
//==================================================================================================================
export default App;
