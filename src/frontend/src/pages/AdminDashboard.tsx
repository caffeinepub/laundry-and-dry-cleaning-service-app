import { useState } from 'react';
import { useGetAllOrders, useInitializeServices } from '../hooks/useQueries';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AdminOrdersList from '../components/AdminOrdersList';
import { LayoutDashboard, Package, Settings, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { OrderStatus } from '../backend';

export default function AdminDashboard() {
  const { data: orders = [], isLoading } = useGetAllOrders();
  const initServices = useInitializeServices();
  const [activeTab, setActiveTab] = useState('overview');

  const handleInitialize = async () => {
    try {
      await initServices.mutateAsync();
      toast.success('Services initialized successfully');
    } catch (error: any) {
      if (error.message?.includes('Unauthorized')) {
        toast.error('Only admins can initialize services');
      } else {
        toast.error(error.message || 'Failed to initialize services');
      }
    }
  };

  const pendingOrders = orders.filter((o) => o.currentStatus === OrderStatus.pending).length;
  const pickedUpOrders = orders.filter((o) => o.currentStatus === OrderStatus.pickedUp).length;
  const inProcessOrders = orders.filter((o) => o.currentStatus === OrderStatus.inProcess).length;
  const outForDeliveryOrders = orders.filter((o) => o.currentStatus === OrderStatus.outForDelivery).length;

  return (
    <div className="container py-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage orders, staff, and services</p>
        </div>
        <Button onClick={handleInitialize} disabled={initServices.isPending} variant="outline" className="gap-2">
          {initServices.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Initializing...
            </>
          ) : (
            <>
              <Settings className="h-4 w-4" />
              Initialize Services
            </>
          )}
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview" className="gap-2">
            <LayoutDashboard className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="orders" className="gap-2">
            <Package className="h-4 w-4" />
            All Orders
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-6 space-y-6">
          {isLoading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardDescription>Pending Orders</CardDescription>
                    <CardTitle className="text-3xl">{pendingOrders}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">Awaiting pickup</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardDescription>Picked Up</CardDescription>
                    <CardTitle className="text-3xl">{pickedUpOrders}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">Ready for processing</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardDescription>In Process</CardDescription>
                    <CardTitle className="text-3xl">{inProcessOrders}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">Being cleaned</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardDescription>Out for Delivery</CardDescription>
                    <CardTitle className="text-3xl">{outForDeliveryOrders}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">On the way</p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Orders</CardTitle>
                  <CardDescription>Latest orders requiring attention</CardDescription>
                </CardHeader>
                <CardContent>
                  <AdminOrdersList limit={5} />
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="orders" className="mt-6">
          <AdminOrdersList />
        </TabsContent>
      </Tabs>
    </div>
  );
}
