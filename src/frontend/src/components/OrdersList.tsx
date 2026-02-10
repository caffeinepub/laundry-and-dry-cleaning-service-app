import { useGetCallerOrders } from '../hooks/useQueries';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Package, Calendar, MapPin } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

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

export default function OrdersList() {
  const { data: orders = [], isLoading } = useGetCallerOrders();

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <Card>
        <CardContent className="flex h-64 flex-col items-center justify-center text-center">
          <Package className="mb-4 h-12 w-12 text-muted-foreground" />
          <h3 className="mb-2 text-lg font-semibold">No orders yet</h3>
          <p className="text-sm text-muted-foreground">Create your first order to get started!</p>
        </CardContent>
      </Card>
    );
  }

  const sortedOrders = [...orders].sort((a, b) => Number(b.id - a.id));

  return (
    <div className="space-y-4">
      {sortedOrders.map((order) => {
        const status = statusConfig[order.currentStatus] || statusConfig.pending;
        const pickupDate = new Date(Number(order.pickupTime) / 1_000_000);
        const deliveryDate = new Date(Number(order.deliveryTime) / 1_000_000);

        return (
          <Card key={order.id.toString()}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    Order #{order.id.toString()}
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {order.services.length} service{order.services.length !== 1 ? 's' : ''}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-start gap-2">
                  <Calendar className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div className="text-sm">
                    <p className="font-medium">Pickup</p>
                    <p className="text-muted-foreground">
                      {pickupDate.toLocaleDateString()} at {pickupDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Calendar className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div className="text-sm">
                    <p className="font-medium">Delivery</p>
                    <p className="text-muted-foreground">
                      {deliveryDate.toLocaleDateString()} at {deliveryDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
                </div>
              </div>

              {order.statusHistory.length > 0 && (
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs font-medium text-muted-foreground">
                    Last updated{' '}
                    {formatDistanceToNow(new Date(Number(order.statusHistory[order.statusHistory.length - 1].timestamp) / 1_000_000), {
                      addSuffix: true,
                    })}
                  </p>
                  {order.statusHistory[order.statusHistory.length - 1].comment && (
                    <p className="mt-1 text-sm">{order.statusHistory[order.statusHistory.length - 1].comment}</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
