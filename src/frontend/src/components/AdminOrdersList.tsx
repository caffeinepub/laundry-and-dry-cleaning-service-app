import { useState } from 'react';
import { useGetAllOrders, useUpdateOrderStatus, useGetServices } from '../hooks/useQueries';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Loader2, Calendar, MapPin, User, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import { OrderStatus } from '../backend';

interface AdminOrdersListProps {
  limit?: number;
}

const statusConfig: Record<
  string,
  { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
  pending: { label: 'Pending', variant: 'secondary' },
  pickedUp: { label: 'Picked Up', variant: 'default' },
  inProcess: { label: 'In Process', variant: 'default' },
  outForDelivery: { label: 'Out for Delivery', variant: 'default' },
  delivered: { label: 'Delivered', variant: 'outline' },
};

const statusOptions: { value: OrderStatus; label: string }[] = [
  { value: OrderStatus.pending, label: 'Pending' },
  { value: OrderStatus.pickedUp, label: 'Picked Up' },
  { value: OrderStatus.inProcess, label: 'In Process' },
  { value: OrderStatus.outForDelivery, label: 'Out for Delivery' },
  { value: OrderStatus.delivered, label: 'Delivered' },
];

export default function AdminOrdersList({ limit }: AdminOrdersListProps) {
  const { data: orders = [], isLoading } = useGetAllOrders();
  const { data: services = [] } = useGetServices();
  const updateStatus = useUpdateOrderStatus();
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const handleStatusUpdate = async (orderId: bigint, newStatus: OrderStatus) => {
    try {
      await updateStatus.mutateAsync({
        orderId,
        newStatus,
        comment: `Status updated to ${statusOptions.find((s) => s.value === newStatus)?.label}`,
      });

      toast.success('Order status updated successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to update order status');
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  let filteredOrders = [...orders];

  if (filterStatus !== 'all') {
    filteredOrders = filteredOrders.filter((order) => order.currentStatus === filterStatus);
  }

  if (searchQuery) {
    filteredOrders = filteredOrders.filter(
      (order) =>
        order.id.toString().includes(searchQuery) ||
        order.contactInfo.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.address.city.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }

  const sortedOrders = filteredOrders.sort((a, b) => Number(b.id - a.id));
  const displayOrders = limit ? sortedOrders.slice(0, limit) : sortedOrders;

  return (
    <div className="space-y-4">
      {!limit && (
        <div className="flex flex-col gap-4 sm:flex-row">
          <Input
            placeholder="Search by order ID, customer name, or city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="sm:max-w-xs"
          />
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="sm:w-48">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Orders</SelectItem>
              {statusOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {displayOrders.length === 0 ? (
        <Card>
          <CardContent className="flex h-32 items-center justify-center text-muted-foreground">
            No orders found
          </CardContent>
        </Card>
      ) : (
        displayOrders.map((order) => {
          const status = statusConfig[order.currentStatus] || statusConfig.pending;
          const pickupDate = new Date(Number(order.pickupTime) / 1_000_000);
          const deliveryDate = new Date(Number(order.deliveryTime) / 1_000_000);

          const orderServices = order.services
            .map((s) => {
              const service = services.find((srv) => srv.id === s.serviceId);
              return service ? `${service.name} (${s.quantityKg}kg)` : null;
            })
            .filter(Boolean);

          return (
            <Card key={order.id.toString()}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      Order #{order.id.toString()}
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </CardTitle>
                    <CardDescription className="mt-1">{orderServices.join(', ')}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex items-start gap-2">
                    <User className="mt-0.5 h-4 w-4 text-muted-foreground" />
                    <div className="text-sm">
                      <p className="font-medium">Customer</p>
                      <p className="text-muted-foreground">{order.contactInfo.name}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Phone className="mt-0.5 h-4 w-4 text-muted-foreground" />
                    <div className="text-sm">
                      <p className="font-medium">Phone</p>
                      <p className="text-muted-foreground">{order.contactInfo.phone}</p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex items-start gap-2">
                    <Calendar className="mt-0.5 h-4 w-4 text-muted-foreground" />
                    <div className="text-sm">
                      <p className="font-medium">Pickup</p>
                      <p className="text-muted-foreground">
                        {pickupDate.toLocaleDateString()} at{' '}
                        {pickupDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Calendar className="mt-0.5 h-4 w-4 text-muted-foreground" />
                    <div className="text-sm">
                      <p className="font-medium">Delivery</p>
                      <p className="text-muted-foreground">
                        {deliveryDate.toLocaleDateString()} at{' '}
                        {deliveryDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div className="text-sm">
                    <p className="font-medium">Address</p>
                    <p className="text-muted-foreground">
                      {order.address.street}, {order.address.city} {order.address.zipcode}
                    </p>
                    {order.address.instructions && (
                      <p className="mt-1 text-xs text-muted-foreground">Note: {order.address.instructions}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <Select
                    value={order.currentStatus}
                    onValueChange={(value) => handleStatusUpdate(order.id, value as OrderStatus)}
                    disabled={updateStatus.isPending}
                  >
                    <SelectTrigger className="w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statusOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {updateStatus.isPending && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
                </div>

                {order.statusHistory.length > 0 && (
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-xs font-medium text-muted-foreground">
                      Last updated{' '}
                      {formatDistanceToNow(
                        new Date(Number(order.statusHistory[order.statusHistory.length - 1].timestamp) / 1_000_000),
                        {
                          addSuffix: true,
                        }
                      )}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}
