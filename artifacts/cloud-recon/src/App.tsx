import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AuthProvider } from "@/hooks/use-auth";
import { AppLayout } from "@/components/layout/AppLayout";
import { AdminLayout } from "@/components/layout/AdminLayout";

// User Pages
import Home from "@/pages/Home";
import Products from "@/pages/Products";
import ProductDetail from "@/pages/ProductDetail";
import Cart from "@/pages/Cart";
import Checkout from "@/pages/Checkout";
import Orders from "@/pages/Orders";
import OrderDetail from "@/pages/OrderDetail";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Account from "@/pages/Account";
import ForgotPassword from "@/pages/ForgotPassword";

// Admin Pages
import AdminDashboard from "@/pages/admin/Dashboard";
import AdminProducts from "@/pages/admin/Products";
import AdminOrders from "@/pages/admin/Orders";
import AdminUsers from "@/pages/admin/Users";
import AdminChat from "@/pages/admin/Chat";
import AdminSettings from "@/pages/admin/Settings";

const queryClient = new QueryClient();

// Helper to wrap user routes
const UserRoute = ({ component: Component }: { component: React.ComponentType }) => (
  <AppLayout>
    <Component />
  </AppLayout>
);

// Helper to wrap admin routes
const AdminRoute = ({ component: Component }: { component: React.ComponentType }) => (
  <AdminLayout>
    <Component />
  </AdminLayout>
);

function Router() {
  return (
    <Switch>
      {/* Public / User Routes */}
      <Route path="/" component={() => <UserRoute component={Home} />} />
      <Route path="/products" component={() => <UserRoute component={Products} />} />
      <Route path="/products/:id" component={() => <UserRoute component={ProductDetail} />} />
      <Route path="/cart" component={() => <UserRoute component={Cart} />} />
      <Route path="/checkout" component={() => <UserRoute component={Checkout} />} />
      <Route path="/orders" component={() => <UserRoute component={Orders} />} />
      <Route path="/orders/:id" component={() => <UserRoute component={OrderDetail} />} />
      <Route path="/login" component={() => <UserRoute component={Login} />} />
      <Route path="/register" component={() => <UserRoute component={Register} />} />
      <Route path="/account" component={() => <UserRoute component={Account} />} />
      <Route path="/forgot-password" component={() => <UserRoute component={ForgotPassword} />} />

      {/* Admin Routes */}
      <Route path="/admin" component={() => <AdminRoute component={AdminDashboard} />} />
      <Route path="/admin/products" component={() => <AdminRoute component={AdminProducts} />} />
      <Route path="/admin/orders" component={() => <AdminRoute component={AdminOrders} />} />
      <Route path="/admin/users" component={() => <AdminRoute component={AdminUsers} />} />
      <Route path="/admin/chat" component={() => <AdminRoute component={AdminChat} />} />
      <Route path="/admin/settings" component={() => <AdminRoute component={AdminSettings} />} />

      <Route component={() => <UserRoute component={NotFound} />} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
