//===========================================================================================
//    LOGIN FORM SUBCOMPONENT (AUTH MODULE)
//    Multi-role, multi-tab login flow aligned with G-Axis Suite, HRMS, and Backend /api/auth/login:
//      1. Two tabs: Admin | Employee
//      2. Admin tab – tries Super Admin first (no org needed).
//         If backend returns requiresOrgSelection: true, displays the Organization Admin panel.
//         Once an organization is selected, submits as Organization Admin.
//      3. Employee tab – loads active organizations and requires org selection upfront.
//      4. Stores ONLY accessToken in localStorage; user, role, org, and permissions live in Redux.
//===========================================================================================

import { useState, useCallback, useEffect, useMemo, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, User, Building2 } from 'lucide-react';
import EmailInput from '../../common/inputs/EmailInput';
import PasswordInput from '../../common/inputs/PasswordInput';
import DropdownInput from '../../common/inputs/DropdownInput';
import Button from '../../common/buttons/Button';
import { useAuth } from '../../../hooks/useAuth';
import { fetchOrganizations, loginUser } from '../../../services/authService';

export const LoginForm = memo(() => {
  const navigate = useNavigate();
  const { isLoading, error, loginStart, loginSuccess, loginFailure, clearError } = useAuth();

  // Tab: 'admin' | 'employee'
  const [activeTab, setActiveTab] = useState('admin');

  // Strict Rule #23: Form inputs MUST initialize completely empty
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  // Organization dropdown data & selection
  const [organizations, setOrganizations] = useState([]);
  const [selectedOrgId, setSelectedOrgId] = useState('');
  const [orgsLoading, setOrgsLoading] = useState(false);

  // Org-selection panel (shown on Admin tab when Super Admin credentials do not match)
  const [requiresOrgSelection, setRequiresOrgSelection] = useState(false);
  const [orgSelectionMessage, setOrgSelectionMessage] = useState('');

  // Clear stale auth error on unmount
  useEffect(() => {
    return () => clearError();
  }, [clearError]);

  // Fetch active organizations when switching to Employee tab
  const loadOrganizations = useCallback(async () => {
    if (organizations.length > 0) return;
    setOrgsLoading(true);
    try {
      const orgs = await fetchOrganizations();
      setOrganizations(orgs);
    } catch {
      setOrganizations([]);
    } finally {
      setOrgsLoading(false);
    }
  }, [organizations.length]);

  useEffect(() => {
    if (activeTab === 'employee') {
      loadOrganizations();
    }
  }, [activeTab, loadOrganizations]);

  // Normalized options for CRM's searchable DropdownInput
  const organizationOptions = useMemo(
    () =>
      organizations.map((org) => ({
        value: String(org.id),
        label: `${org.displayName || org.name}${org.code ? ` (${org.code})` : ''}`,
      })),
    [organizations]
  );

  // Switch between Admin and Employee tabs
  const handleTabSwitch = useCallback(
    (tab) => {
      setActiveTab(tab);
      setRequiresOrgSelection(false);
      setOrgSelectionMessage('');
      setSelectedOrgId('');
      clearError();
    },
    [clearError]
  );

  // Main form submission
  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();

      const trimmedEmail = email.trim();
      const trimmedPassword = password.trim();

      if (!trimmedEmail) {
        loginFailure('Please enter your email address.');
        return;
      }

      if (!trimmedPassword) {
        loginFailure('Please enter your password.');
        return;
      }

      if (activeTab === 'employee' && !selectedOrgId) {
        loginFailure('Please select your organization.');
        return;
      }

      if (activeTab === 'admin' && requiresOrgSelection && !selectedOrgId) {
        loginFailure('Please select your organization to continue as Organization Admin.');
        return;
      }

      loginStart();

      try {
        const result = await loginUser({
          email: trimmedEmail,
          password: trimmedPassword,
          loginType: activeTab,
          organizationId: selectedOrgId || null,
          rememberMe,
        });

        // Case A: Backend asks for organization selection (Admin tab, Super Admin not matched)
        if (result?.requiresOrgSelection || result?.data?.requiresOrgSelection) {
          const orgs = result?.data?.organizations || [];
          if (orgs.length > 0) {
            setOrganizations(orgs);
          }
          setRequiresOrgSelection(true);
          setOrgSelectionMessage(
            result?.message ||
              'Super Admin credentials not matched. Please select your organization to continue as Organization Admin.'
          );
          loginFailure(null);
          return;
        }

        // Case B: Backend returned failure
        if (!result?.success || !result?.data?.accessToken) {
          loginFailure(result?.message || 'Login failed. Please verify your credentials.');
          return;
        }

        // Case C: Successful login - take role & user details directly from API response
        const {
          accessToken,
          user,
          organization,
          products,
          role,
          is_super_admin,
          is_org_admin,
          is_employee,
          onboardingComplete,
        } = result.data;

        loginSuccess({
          accessToken,
          user,
          organization: organization || null,
          products: products || [],
          role: role || user?.role || null,
          is_super_admin: Boolean(is_super_admin),
          is_org_admin: Boolean(is_org_admin),
          is_employee: Boolean(is_employee),
          onboardingComplete: Boolean(onboardingComplete ?? user?.onboardingComplete ?? true),
        });

        navigate('/dashboard', { replace: true });
      } catch (err) {
        loginFailure(err?.message || 'Login failed. Please verify your credentials.');
      }
    },
    [
      email,
      password,
      activeTab,
      selectedOrgId,
      requiresOrgSelection,
      rememberMe,
      loginStart,
      loginSuccess,
      loginFailure,
      navigate,
    ]
  );

  // Dynamic submit button label
  const buttonLabel = useMemo(() => {
    if (isLoading) return 'Signing in...';
    if (activeTab === 'admin' && requiresOrgSelection) return 'Sign in as Organization Admin';
    if (activeTab === 'employee') return 'Sign in as Employee';
    return 'Sign in as Admin';
  }, [isLoading, activeTab, requiresOrgSelection]);

  return (
    <div className="flex flex-col pt-[36px] pb-[56px] px-[24px] sm:px-[48px] gap-[22px] w-full">
      {/* Header / Titles */}
      <div className="text-center">
        <h1 className="text-2xl md:text-[26px] font-bold text-black-90 tracking-tight leading-tight">
          Sign in to your account
        </h1>
        <p className="text-xs sm:text-sm text-black-90/60 font-medium mt-1.5">
          Welcome back! Select your login type to proceed.
        </p>
      </div>

      {/* Tab Switcher: Admin (Super Admin & Org Admin) | Employee */}
      <div
        data-ui-style="joined-control"
        className="flex w-full rounded-[7px] bg-gray border-b-2 border-stroke/80 p-1 gap-1"
      >
        <button
          type="button"
          data-ui-style="filter-tab"
          onClick={() => handleTabSwitch('admin')}
          title="Sign in as Super Admin or Organization Admin"
          className={`flex-1 flex items-center justify-center gap-1.5 h-9 rounded-[5px] text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === 'admin'
              ? 'bg-white-100 text-primary border-b-2 border-primary/30'
              : 'text-black-90/60 hover:text-black-90'
          }`}
        >
          <Crown size={15} className="shrink-0" />
          <span>Admin</span>
        </button>

        <button
          type="button"
          data-ui-style="filter-tab"
          onClick={() => handleTabSwitch('employee')}
          title="Sign in as Employee"
          className={`flex-1 flex items-center justify-center gap-1.5 h-9 rounded-[5px] text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === 'employee'
              ? 'bg-white-100 text-primary border-b-2 border-primary/30'
              : 'text-black-90/60 hover:text-black-90'
          }`}
        >
          <User size={15} className="shrink-0" />
          <span>Employee</span>
        </button>
      </div>

      {/* Tab Helper Hint */}
      <p className="text-xs text-black-90/50 text-center -mt-2">
        {activeTab === 'admin'
          ? 'Super Administrators & Organization Admins sign in here'
          : 'Employees sign in with their assigned organization credentials'}
      </p>

      {/* Form Card */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-full">
        {/* Org Selection Panel (Admin tab when Super Admin credentials do not match) */}
        {activeTab === 'admin' && requiresOrgSelection && (
          <div className="border border-primary/25 bg-primary/5 rounded-[7px] p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-primary">
                <Building2 size={16} className="shrink-0" />
                <span className="text-xs font-bold">Select Organization</span>
              </div>
              <span className="text-[11px] font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded-[5px]">
                Organization Admin
              </span>
            </div>

            <p className="text-xs text-black-90/70 leading-relaxed">
              {orgSelectionMessage}
            </p>

            <DropdownInput
              id="admin-organization"
              name="organizationId"
              value={selectedOrgId}
              options={organizationOptions}
              placeholder={orgsLoading ? 'Loading organizations...' : '-- Choose Organization --'}
              disabled={orgsLoading}
              onChange={(e) => {
                setSelectedOrgId(e.target.value);
                if (error) clearError();
              }}
              selectClassName="w-full h-[40px] px-3 pr-8 bg-white-100 border-b-2 border-primary/40 rounded-[7px] text-xs text-black-90 placeholder:select-none font-medium focus:outline-none cursor-pointer transition-all disabled:bg-gray disabled:cursor-not-allowed"
            />
          </div>
        )}

        {/* Employee Tab: Organization Selector Always Visible */}
        {activeTab === 'employee' && (
          <DropdownInput
            id="employee-organization"
            name="organizationId"
            label={
              <span>
                Organization <span className="text-alert">*</span>
              </span>
            }
            value={selectedOrgId}
            options={organizationOptions}
            placeholder={orgsLoading ? 'Loading organizations...' : '-- Select Your Organization --'}
            disabled={orgsLoading}
            onChange={(e) => {
              setSelectedOrgId(e.target.value);
              if (error) clearError();
            }}
            required
          />
        )}

        {/* Email Input */}
        <EmailInput
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (requiresOrgSelection) {
              setRequiresOrgSelection(false);
              setOrgSelectionMessage('');
              setSelectedOrgId('');
            }
            if (error) clearError();
          }}
          placeholder="Enter your email"
          required
          // error={fieldErrors.email}
        />

        {/* Password Input with Forgot Password Link */}
        <PasswordInput
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (error) clearError();
          }}
          placeholder="Enter your password"
          forgotPasswordLink="/forgot-password"
          required
          // error={fieldErrors.password}
        />

        {/* Remember Me */}
        <div className="flex items-center justify-between text-xs font-medium">
          <label className="flex items-center gap-2 cursor-pointer text-black-90/70">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded-[4px] border-b-2 border-stroke/80 text-primary accent-primary cursor-pointer"
            />
            <span>Remember me</span>
          </label>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-2.5 text-xs font-semibold text-alert bg-alert-light border border-alert-border rounded-[7px] text-center">
            {error}
          </div>
        )}

        {/* Submit Button */}
        <div className="mt-1">
          <Button
            type="submit"
            disabled={isLoading}
            className="w-full h-[42px] bg-primary hover:bg-primary/95 text-white-100 font-semibold text-sm rounded-[7px] border-b-2 border-stroke/80 transition-all cursor-pointer"
          >
            {buttonLabel}
          </Button>
        </div>
      </form>
    </div>
  );
});

LoginForm.displayName = 'LoginForm';

export default LoginForm;
