//===========================================================================================
//    USE AUTH CUSTOM HOOK
//    Reusable authentication state hook providing current user data and auth actions.
//    Storage contract:
//      - Only accessToken in localStorage
//      - All user/org/role data lives in Redux
//===========================================================================================

import { useSelector, useDispatch } from 'react-redux';
import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  loginStart,
  loginSuccess,
  loginFailure,
  logout,
  clearError,
} from '../store/slices/authSlice';

export const useAuth = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const {
    user,
    organization,
    products,
    role,
    is_super_admin,
    is_org_admin,
    is_employee,
    onboardingComplete,
    token,
    isAuthenticated,
    isLoading,
    error,
  } = useSelector((state) => state.auth);

  const handleLoginStart = useCallback(() => {
    dispatch(loginStart());
  }, [dispatch]);

  const handleLoginSuccess = useCallback(
    (authData) => {
      dispatch(loginSuccess(authData));
    },
    [dispatch]
  );

  const handleLoginFailure = useCallback(
    (errorMessage) => {
      dispatch(loginFailure(errorMessage));
    },
    [dispatch]
  );

  const handleLogout = useCallback(
    (redirectPath = '/login') => {
      dispatch(logout());
      if (redirectPath) {
        navigate(redirectPath, { replace: true });
      }
    },
    [dispatch, navigate]
  );

  const handleClearError = useCallback(() => {
    dispatch(clearError());
  }, [dispatch]);

  return {
    user,
    organization,
    products,
    role,
    is_super_admin,
    is_org_admin,
    is_employee,
    onboardingComplete,
    token,
    isAuthenticated,
    isLoading,
    error,
    loginStart: handleLoginStart,
    loginSuccess: handleLoginSuccess,
    loginFailure: handleLoginFailure,
    logout: handleLogout,
    clearError: handleClearError,
  };
};

export default useAuth;
