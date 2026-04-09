import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { AdminAuthProvider, useAdminAuth } from "@/context/AdminAuthContext";
import Layout from "@/components/Layout";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import DriversApproval from "@/pages/DriversApproval";
import DriversManagement from "@/pages/DriversManagement";
import RidersManagement from "@/pages/RidersManagement";
import RoutesManagement from "@/pages/RoutesManagement";
import StationsManagement from "@/pages/StationsManagement";
import AreaManagement from "@/pages/AreaManagement";
import ShiftManagement from "@/pages/ShiftManagement";
import QueueMonitoring from "@/pages/QueueMonitoring";
import TripManagement from "@/pages/TripManagement";
import BookingManagement from "@/pages/BookingManagement";
import PaymentMonitoring from "@/pages/PaymentMonitoring";
import PricingMatrix from "@/pages/PricingMatrix";
import LiveTripMonitoring from "@/pages/LiveTripMonitoring";
import IntermediateStations from "@/pages/IntermediateStations";
import UserProfiles from "@/pages/UserProfiles";
import ActivityLog from "@/pages/ActivityLog";
import Settings from "@/pages/Settings";

function AppRoutes() {
  const { admin, isLoading } = useAdminAuth();

  if (isLoading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--background)" }}>
        <div style={{ textAlign: "center", color: "var(--muted-foreground)" }}>
          <div style={{ width: 44, height: 44, background: "var(--primary)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
            <span className="material-symbols-outlined" style={{ color: "#fff", fontSize: 24 }}>directions_bus</span>
          </div>
          Loading Muasla Admin...
        </div>
      </div>
    );
  }

  if (!admin) {
    return (
      <Switch>
        <Route path="/login" component={Login} />
        <Route><Redirect to="/login" /></Route>
      </Switch>
    );
  }

  return (
    <Layout>
      <Switch>
        <Route path="/" ><Redirect to="/dashboard" /></Route>
        <Route path="/login"><Redirect to="/dashboard" /></Route>
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/drivers/approval" component={DriversApproval} />
        <Route path="/drivers" component={DriversManagement} />
        <Route path="/riders" component={RidersManagement} />
        <Route path="/routes" component={RoutesManagement} />
        <Route path="/stations" component={StationsManagement} />
        <Route path="/areas" component={AreaManagement} />
        <Route path="/shifts" component={ShiftManagement} />
        <Route path="/queue" component={QueueMonitoring} />
        <Route path="/trips" component={TripManagement} />
        <Route path="/bookings" component={BookingManagement} />
        <Route path="/payments" component={PaymentMonitoring} />
        <Route path="/pricing" component={PricingMatrix} />
        <Route path="/live" component={LiveTripMonitoring} />
        <Route path="/intermediate" component={IntermediateStations} />
        <Route path="/profiles" component={UserProfiles} />
        <Route path="/activity" component={ActivityLog} />
        <Route path="/settings" component={Settings} />
        <Route><Redirect to="/dashboard" /></Route>
      </Switch>
    </Layout>
  );
}

const base = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function App() {
  return (
    <AdminAuthProvider>
      <WouterRouter base={base}>
        <AppRoutes />
      </WouterRouter>
    </AdminAuthProvider>
  );
}
