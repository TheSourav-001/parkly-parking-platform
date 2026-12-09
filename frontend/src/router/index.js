import { createRouter, createWebHistory } from 'vue-router'
import HomePage from '../components/HomePage.vue'
import DesignSystemShowcase from '../components/DesignSystemShowcase.vue'
import LoginView from '../views/auth/LoginView.vue'
import RegisterView from '../views/auth/RegisterView.vue'
import ForgotPasswordView from '../views/auth/ForgotPasswordView.vue'
import ResetPasswordView from '../views/auth/ResetPasswordView.vue'
import ProfileView from '../views/ProfileView.vue'
import TermsView from '../views/legal/TermsView.vue'
import PrivacyView from '../views/legal/PrivacyView.vue'
import CancellationPolicyView from '../views/legal/CancellationPolicyView.vue'
import LocationDataUseView from '../views/legal/LocationDataUseView.vue'
import ContactView from '../views/ContactView.vue'
import OperatorEnquiryView from '../views/OperatorEnquiryView.vue'
import { useAuthStore } from '../stores/auth'
import { enterOperatorPreview, exitOperatorPreview, isOperatorPreviewMode } from '../services/operatorPreview'

const routes = [
  {
    path: '/',
    name: 'home',
    component: HomePage,
    meta: { title: 'Parkly — Discover & Book Smart Parking', isAuth: false },
  },
  {
    path: '/find-parking',
    name: 'find-parking',
    component: () => import('../views/FindParkingView.vue'),
    meta: { title: 'Find Parking — Parkly', isAuth: false },
  },
  {
    path: '/ask-parkly',
    name: 'ask-parkly',
    component: () => import('../views/AskParklyView.vue'),
    meta: { title: 'Ask Parkly AI — Parkly', isAuth: false },
  },
  {
  path: '/parking/:id',
  name: 'parking-details',
  component: () => import('../views/ParkingDetailsView.vue'),
  meta: { title: 'Parking Details — Parkly' },
  },
  {
    path: '/parking/:id/reviews',
    name: 'parking-reviews',
    component: () => import('../views/ParkingReviewsView.vue'),
    meta: { title: 'Parking Reviews — Parkly' },
  },
  {
    path: '/notifications',
    name: 'notifications',
    component: () => import('../views/NotificationsView.vue'),
    meta: { title: 'Notifications — Parkly', requiresAuth: true },
  },
  {
    path: '/booking/:facilityId',
    name: 'booking-details',
    component: () => import('../views/booking/BookingDetailsView.vue'),
    meta: { title: 'Reserve Parking — Parkly', requiresAuth: true },
  },
  {
    path: '/booking/:bookingId/review',
    name: 'booking-review',
    component: () => import('../views/booking/BookingReviewView.vue'),
    meta: { title: 'Review Booking — Parkly', requiresAuth: true },
  },
  {
    path: '/booking/:bookingId/payment',
    name: 'booking-payment',
    component: () => import('../views/booking/BookingPaymentView.vue'),
    meta: { title: 'Payment — Parkly', requiresAuth: true },
  },
  {
    path: '/booking/:bookingId/confirmation',
    name: 'booking-confirmation',
    component: () => import('../views/booking/BookingSuccessView.vue'),
    meta: { title: 'Booking Confirmed — Parkly', requiresAuth: true },
  },
  {
    path: '/operator',
    component: () => import('../layouts/OperatorDashboardLayout.vue'),
    meta: {
      requiresAuth: true,
      requiresOperator: true,
      operatorLayout: true,
    },
    children: [
      {
        path: '',
        name: 'operator-overview',
        component: () => import('../views/operator/OperatorOverviewView.vue'),
        meta: { title: 'Overview — Parkly Operator', pageTitle: 'Overview' },
      },
      {
        path: 'facilities',
        name: 'operator-facilities',
        component: () => import('../views/operator/OperatorFacilitiesView.vue'),
        meta: { title: 'My Facilities — Parkly Operator', pageTitle: 'My Facilities' },
      },
      {
        path: 'bookings',
        name: 'operator-bookings',
        component: () => import('../views/operator/OperatorBookingsView.vue'),
        meta: { title: 'Bookings — Parkly Operator', pageTitle: 'Bookings' },
      },
      {
        path: 'reviews',
        name: 'operator-reviews',
        component: () => import('../views/operator/OperatorReviewsView.vue'),
        meta: { title: 'Reviews & Ratings — Parkly Operator', pageTitle: 'Reviews & Ratings' },
      },
      {
        path: 'occupancy',
        name: 'operator-occupancy',
        component: () => import('../views/operator/OperatorOccupancyView.vue'),
        meta: { title: 'Live Occupancy — Parkly Operator', pageTitle: 'Live Occupancy' },
      },
      {
        path: 'availability',
        name: 'operator-availability',
        component: () => import('../views/operator/OperatorAvailabilityView.vue'),
        meta: { title: 'Pricing & Availability — Parkly Operator', pageTitle: 'Pricing & Availability' },
      },
      {
        path: 'settings',
        name: 'operator-settings',
        component: () => import('../views/operator/OperatorSettingsView.vue'),
        meta: { title: 'Settings — Parkly Operator', pageTitle: 'Settings' },
      },
    ],
  },
  {
    path: '/profile',
    name: 'profile',
    component: ProfileView,
    meta: { title: 'My Profile — Parkly', isAuth: false, requiresAuth: true },
  },
  {
    path: '/design-system',
    name: 'design-system',
    component: DesignSystemShowcase,
    meta: { title: 'Parkly — Design System', isAuth: false },
  },
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { title: 'Sign In — Parkly', isAuth: true, guestOnly: true },
  },
  {
    path: '/register',
    name: 'register',
    component: RegisterView,
    meta: { title: 'Create Account — Parkly', isAuth: true, guestOnly: true },
  },
  {
    path: '/forgot-password',
    name: 'forgot-password',
    component: ForgotPasswordView,
    meta: { title: 'Forgot Password — Parkly', isAuth: true, guestOnly: true },
  },
  {
    path: '/reset-password',
    name: 'reset-password',
    component: ResetPasswordView,
    meta: { title: 'Reset Password — Parkly', isAuth: true, guestOnly: true },
  },
  {
    path: '/terms',
    name: 'terms',
    component: TermsView,
    meta: { title: 'Terms of Service — Parkly', isAuth: false },
  },
  {
    path: '/privacy',
    name: 'privacy',
    component: PrivacyView,
    meta: { title: 'Privacy Policy — Parkly', isAuth: false },
  },
  {
    path: '/cancellation-policy',
    name: 'cancellation-policy',
    component: CancellationPolicyView,
    meta: { title: 'Cancellation & Refund Policy — Parkly', isAuth: false },
  },
  {
    path: '/location-and-data-use',
    name: 'location-and-data-use',
    component: LocationDataUseView,
    meta: { title: 'Location & Data Use — Parkly', isAuth: false },
  },
  {
    path: '/contact',
    name: 'contact',
    component: ContactView,
    meta: { title: 'Contact Support — Parkly', isAuth: false },
  },
  {
    path: '/operators/enquiry',
    name: 'operators-enquiry',
    component: OperatorEnquiryView,
    meta: { title: 'List Your Parking — Parkly', isAuth: false },
  },
  {
    path: '/admin/login',
    name: 'AdminLogin',
    component: () => import('../views/admin/AdminLoginView.vue'),
    meta: { title: 'Admin Sign In — Parkly' },
  },
  {
    path: '/admin',
    component: () => import('../components/admin/AdminLayout.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, title: 'Admin Dashboard — Parkly' },
    children: [
      { path: '', name: 'AdminOverview', component: () => import('../views/admin/AdminOverviewView.vue'), meta: { title: 'Admin Overview — Parkly' } },
      { path: 'facilities', name: 'AdminFacilities', component: () => import('../views/admin/AdminFacilitiesView.vue'), meta: { title: 'Facilities & Rates — Parkly Admin' } },
      { path: 'master-data', name: 'AdminMasterData', component: () => import('../views/admin/AdminMasterDataView.vue'), meta: { title: 'Vehicles & Locations — Parkly Admin' } },
      { path: 'bookings', name: 'AdminBookings', component: () => import('../views/admin/AdminBookingsView.vue'), meta: { title: 'Bookings — Parkly Admin' } },
      { path: 'payments', name: 'AdminPayments', component: () => import('../views/admin/AdminPaymentsView.vue'), meta: { title: 'Payments & Invoices — Parkly Admin' } },
      { path: 'users', name: 'AdminUsers', component: () => import('../views/admin/AdminUsersView.vue'), meta: { title: 'Users & Roles — Parkly Admin' } },
      { path: 'enquiries', name: 'AdminEnquiries', component: () => import('../views/admin/AdminEnquiriesView.vue'), meta: { title: 'Operator Enquiries — Parkly Admin' } },
      { path: 'reviews', name: 'AdminReviews', component: () => import('../views/admin/AdminReviewsView.vue'), meta: { title: 'Reviews Moderation — Parkly Admin' } },
      { path: 'support', name: 'AdminSupport', component: () => import('../views/admin/AdminSupportView.vue'), meta: { title: 'Support & Newsletter — Parkly Admin' } },
      { path: 'audit-logs', name: 'AdminAuditLogs', component: () => import('../views/admin/AdminAuditLogsView.vue'), meta: { title: 'Audit Logs & System — Parkly Admin' } },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    }
    if (to.hash) {
      // Map cross-route and footer aliases to actual section element IDs
      const aliasMap = {
        '#find-parking': '#discovery',
        '#journey': '#journey',
        '#how-it-works': '#journey',
        '#pricing': '#pricing',
        '#featured': '#pricing',
        '#operators': '#operators',
        '#faq': '#faq',
        '#support': '#faq',
      }
      const targetHash = aliasMap[to.hash] || to.hash

      return new Promise((resolve) => {
        // Wait slightly for DOM to settle if navigating between distinct routes
        setTimeout(() => {
          try {
            const el = document.querySelector(targetHash)
            if (el) {
              resolve({ el: targetHash, behavior: 'smooth', top: 110 })
            } else {
              resolve({ top: 0, behavior: 'smooth' })
            }
          } catch {
            resolve({ top: 0, behavior: 'smooth' })
          }
        }, 120)
      })
    }
    return { top: 0 }
  },
})

// Route guard to handle guestOnly & requiresAuth routes and post-Google callback.
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  const currentRole = authStore.userRole || authStore.user?.role
  const isRealOperator = authStore.isAuthenticated && currentRole === 'operator'

  if (import.meta.env.DEV && to.meta?.operatorLayout && to.query.preview === '1' && !isRealOperator) {
    enterOperatorPreview()
  } else if (!to.meta?.operatorLayout || isRealOperator) {
    exitOperatorPreview()
  }

  // The local preview bypasses only the UI guard when explicitly entered (?preview=1).
  const isLocalOperatorPreview =
    import.meta.env.DEV &&
    Boolean(to.meta?.operatorLayout) &&
    !isRealOperator &&
    (to.query.preview === '1' || isOperatorPreviewMode())

  // Handle Google OAuth callback parameter on arrival at any route
  if (to.query.google === 'success') {
    await authStore.handleGoogleCallback()
    // Clean up temporary google query parameter from URL
    const query = { ...to.query }
    delete query.google
    return next({ path: to.path, query, replace: true })
  }

  // Prevent authenticated users from visiting guestOnly auth pages
  if (to.meta?.guestOnly && authStore.isAuthenticated) {
    if (currentRole === 'operator') return next({ path: '/operator' })
    if (currentRole === 'admin') return next({ path: '/admin' })
    return next({ path: '/' })
  }

  // Prevent unauthenticated users from visiting requiresAuth pages
  if (to.meta?.requiresAuth && !authStore.isAuthenticated && !isLocalOperatorPreview) {
    if (to.meta?.requiresAdmin) {
      return next({ path: '/admin/login', query: { redirect: to.fullPath } })
    }
    return next({ path: '/login', query: { redirect: to.fullPath } })
  }

  // Prevent non-admin users from visiting requiresAdmin pages
  if (to.meta?.requiresAdmin && authStore.user?.role !== 'admin') {
    return next({ path: '/admin/login', query: { redirect: to.fullPath } })
  }

  if (to.meta?.requiresOperator && !isLocalOperatorPreview) {
    if (authStore.userRole !== 'operator') {
      return next({ path: '/profile' })
    }

    if (!authStore.user?.is_active) {
      await authStore.logout()
      return next({ path: '/login', query: { account: 'inactive' } })
    }
  }

  next()
})

// Update browser document title on route transition
router.afterEach((to) => {
  if (to.meta && to.meta.title) {
    document.title = to.meta.title
  }
})

// Recover from failed dynamic chunk loading or route loading errors
router.onError((error, to) => {
  console.error('[Parkly Router Error]:', error)
  if (
    error?.message?.includes('Failed to fetch dynamically imported module') ||
    error?.message?.includes('Importing a module script failed')
  ) {
    if (!window.__parkly_reloaded__) {
      window.__parkly_reloaded__ = true
      window.location.href = to.fullPath
    }
  }
})

export default router
