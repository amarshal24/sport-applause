import { Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import AccessibilityToolbar from "@/components/AccessibilityToolbar";
import DeafAccessibilityBridge from "@/components/DeafAccessibilityBridge";
import QuickNavMenu from "@/components/QuickNavMenu";
import { DeafAccessibilityProvider } from "@/hooks/useDeafAccessibility";
import { lazyWithRetry as lazy } from "@/lib/lazyWithRetry";
import { PageLoadBoundary } from "@/components/PageLoadBoundary";
import AppAccessBoundary from '@/components/AppAccessBoundary';

// Lazy load pages for faster initial load
const Index = lazy(() => import("./pages/Index"));
const MarketingHome = lazy(() => import("./pages/MarketingHome"));
const Founding100 = lazy(() => import("./pages/Founding100"));
const Updates = lazy(() => import("./pages/Updates"));
const ThankYou = lazy(() => import("./pages/ThankYou"));
const AdminFounding100 = lazy(() => import("./pages/AdminFounding100"));
const AdminFounders = lazy(() => import("./pages/AdminFounders"));
const AdminSubscribers = lazy(() => import("./pages/AdminSubscribers"));
const Unsubscribe = lazy(() => import("./pages/Unsubscribe"));
const Auth = lazy(() => import("./pages/Auth"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Profile = lazy(() => import("./pages/Profile"));

const Games = lazy(() => import("./pages/Games"));
const ARStudio = lazy(() => import("./pages/ARStudio"));
const MotivationQuotes = lazy(() => import("./pages/MotivationQuotes"));
const VideoEditor = lazy(() => import("./pages/VideoEditor"));
const MotionStudio = lazy(() => import("./pages/MotionStudio"));
const TimelineEditor = lazy(() => import("./pages/TimelineEditor"));
const Recruiting = lazy(() => import("./pages/Recruiting"));
const Podcasts = lazy(() => import("./pages/Podcasts"));
const LiveStreams = lazy(() => import("./pages/LiveStreams"));
const StreamReplay = lazy(() => import("./pages/StreamReplay"));
const Trending = lazy(() => import("./pages/Trending"));
const Fans = lazy(() => import("./pages/Fans"));
const TopPlays = lazy(() => import("./pages/TopPlays"));
const WatchLater = lazy(() => import("./pages/WatchLater"));
const BlockedUsers = lazy(() => import("./pages/BlockedUsers"));
const Terms = lazy(() => import("./pages/Terms"));
const Privacy = lazy(() => import("./pages/Privacy"));
const CommunityGuidelines = lazy(() => import("./pages/CommunityGuidelines"));
const Support = lazy(() => import("./pages/Support"));
const Copyright = lazy(() => import("./pages/Copyright"));
const Messages = lazy(() => import("./pages/Messages"));
const AthleteProfile = lazy(() => import("./pages/AthleteProfile"));
const RecruiterDashboard = lazy(() => import("./pages/RecruiterDashboard"));
const Search = lazy(() => import("./pages/Search"));
const Marketplace = lazy(() => import("./pages/Marketplace"));
const Moderation = lazy(() => import("./pages/Moderation"));
const AdminPayouts = lazy(() => import("./pages/AdminPayouts"));
const AdminRevenue = lazy(() => import("./pages/AdminRevenue"));
const AdminLaunch = lazy(() => import('./pages/AdminLaunch'));
const AdminGameTesting = lazy(() => import('./pages/AdminGameTesting'));
const Purchases = lazy(() => import("./pages/Purchases"));
const PodcastThankYou = lazy(() => import('./pages/PodcastThankYou'));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent"));
const CheckoutReturn = lazy(() => import("./pages/CheckoutReturn"));
const NotFound = lazy(() => import("./pages/NotFound"));


const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes
      refetchOnWindowFocus: false,
    },
  },
});

// Loading fallback component
const PageLoader = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <DeafAccessibilityProvider>
          <Toaster />
          <Sonner />
          <DeafAccessibilityBridge />
          <BrowserRouter>
            <PageLoadBoundary>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route element={<AppAccessBoundary />}>
                <Route path="/" element={<Index />} />
                <Route path="/welcome" element={<MarketingHome />} />
                <Route path="/founding100" element={<Founding100 />} />
                <Route path="/updates" element={<Updates />} />
                <Route path="/thank-you" element={<ThankYou />} />
                <Route path="/admin/founding100" element={<AdminFounding100 />} />
                <Route path="/admin/founders" element={<AdminFounders />} />
                <Route path="/admin/subscribers" element={<AdminSubscribers />} />
                <Route path="/unsubscribe" element={<Unsubscribe />} />
                <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/profile" element={<Profile />} />
                
                <Route path="/games" element={<Games />} />
                <Route path="/motivation" element={<MotivationQuotes />} />
                <Route path="/editor" element={<VideoEditor />} />
                <Route path="/motion-studio" element={<MotionStudio />} />
                <Route path="/timeline-editor" element={<TimelineEditor />} />
                <Route path="/animation-center" element={<VideoEditor />} />
                <Route path="/recruiting" element={<Recruiting />} />
                <Route path="/podcasts" element={<Podcasts />} />
                <Route path="/live" element={<LiveStreams />} />
                <Route path="/live/replay/:streamId" element={<StreamReplay />} />
                <Route path="/trending" element={<Trending />} />
                <Route path="/ar-studio" element={<ARStudio />} />
                <Route path="/fans" element={<Fans />} />
                <Route path="/top-plays" element={<TopPlays />} />
                <Route path="/watch-later" element={<WatchLater />} />
                <Route path="/blocked" element={<BlockedUsers />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/community-guidelines" element={<CommunityGuidelines />} />
                <Route path="/support" element={<Support />} />
                <Route path="/copyright" element={<Copyright />} />
                <Route path="/messages" element={<Messages />} />
                <Route path="/athlete/:userId" element={<AthleteProfile />} />
                <Route path="/recruiter-dashboard" element={<RecruiterDashboard />} />
                <Route path="/search" element={<Search />} />
<Route path="/marketplace" element={<Marketplace />} />
                <Route path="/moderation" element={<Moderation />} />
                <Route path="/admin/payouts" element={<AdminPayouts />} />
                <Route path="/admin/revenue" element={<AdminRevenue />} />
                <Route path="/admin/launch" element={<AdminLaunch />} />
                <Route path="/admin/game-testing" element={<AdminGameTesting />} />
                <Route path="/purchases" element={<Purchases />} />
                <Route path="/podcasts/thank-you" element={<PodcastThankYou />} />
                <Route path="/checkout/return" element={<CheckoutReturn />} />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
                </Route>
              </Routes>
            </Suspense>
            </PageLoadBoundary>
            <QuickNavMenu />
            <AccessibilityToolbar />
          </BrowserRouter>
        </DeafAccessibilityProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
