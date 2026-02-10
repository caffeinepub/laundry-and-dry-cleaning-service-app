import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import NewOrderForm from '../components/NewOrderForm';
import OrdersList from '../components/OrdersList';
import { Package, Plus } from 'lucide-react';

export default function CustomerDashboard() {
  const [activeTab, setActiveTab] = useState('orders');

  return (
    <div className="container py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">My Dashboard</h1>
        <p className="text-muted-foreground">Manage your laundry orders and track deliveries</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="orders" className="gap-2">
            <Package className="h-4 w-4" />
            My Orders
          </TabsTrigger>
          <TabsTrigger value="new-order" className="gap-2">
            <Plus className="h-4 w-4" />
            New Order
          </TabsTrigger>
        </TabsList>

        <TabsContent value="orders" className="mt-6">
          <OrdersList />
        </TabsContent>

        <TabsContent value="new-order" className="mt-6">
          <NewOrderForm onSuccess={() => setActiveTab('orders')} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
