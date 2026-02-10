import { useState, useEffect } from 'react';
import { useGetServices, useGetCallerUserProfile, useCreateOrder } from '../hooks/useQueries';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Loader2, Calendar, MapPin } from 'lucide-react';
import type { ServiceSelection } from '../backend';

interface NewOrderFormProps {
  onSuccess?: () => void;
}

export default function NewOrderForm({ onSuccess }: NewOrderFormProps) {
  const { data: services = [], isLoading: servicesLoading } = useGetServices();
  const { data: userProfile } = useGetCallerUserProfile();
  const createOrder = useCreateOrder();

  const [selectedServices, setSelectedServices] = useState<Map<bigint, { quantity: number; instructions: string }>>(
    new Map()
  );
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('');
  const [useProfileAddress, setUseProfileAddress] = useState(true);
  const [customAddress, setCustomAddress] = useState({
    street: '',
    city: '',
    zipcode: '',
    instructions: '',
  });

  useEffect(() => {
    if (userProfile && useProfileAddress) {
      setCustomAddress({
        street: userProfile.address.street,
        city: userProfile.address.city,
        zipcode: userProfile.address.zipcode,
        instructions: userProfile.address.instructions || '',
      });
    }
  }, [userProfile, useProfileAddress]);

  const handleServiceToggle = (serviceId: bigint, checked: boolean) => {
    const newSelected = new Map(selectedServices);
    if (checked) {
      newSelected.set(serviceId, { quantity: 1, instructions: '' });
    } else {
      newSelected.delete(serviceId);
    }
    setSelectedServices(newSelected);
  };

  const handleQuantityChange = (serviceId: bigint, quantity: number) => {
    const newSelected = new Map(selectedServices);
    const current = newSelected.get(serviceId);
    if (current) {
      newSelected.set(serviceId, { ...current, quantity: Math.max(0.5, quantity) });
      setSelectedServices(newSelected);
    }
  };

  const handleInstructionsChange = (serviceId: bigint, instructions: string) => {
    const newSelected = new Map(selectedServices);
    const current = newSelected.get(serviceId);
    if (current) {
      newSelected.set(serviceId, { ...current, instructions });
      setSelectedServices(newSelected);
    }
  };

  const calculateTotal = () => {
    let total = 0;
    selectedServices.forEach((data, serviceId) => {
      const service = services.find((s) => s.id === serviceId);
      if (service) {
        total += service.pricePerKg * data.quantity;
      }
    });
    return total.toFixed(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedServices.size === 0) {
      toast.error('Please select at least one service');
      return;
    }

    if (!pickupDate || !pickupTime || !deliveryDate || !deliveryTime) {
      toast.error('Please fill in all date and time fields');
      return;
    }

    if (!useProfileAddress && (!customAddress.street || !customAddress.city || !customAddress.zipcode)) {
      toast.error('Please provide a complete address');
      return;
    }

    const pickupDateTime = new Date(`${pickupDate}T${pickupTime}`);
    const deliveryDateTime = new Date(`${deliveryDate}T${deliveryTime}`);

    if (deliveryDateTime <= pickupDateTime) {
      toast.error('Delivery time must be after pickup time');
      return;
    }

    const servicesSelected: ServiceSelection[] = Array.from(selectedServices.entries()).map(([serviceId, data]) => ({
      serviceId,
      quantityKg: data.quantity,
      specialInstructions: data.instructions || undefined,
    }));

    try {
      await createOrder.mutateAsync({
        servicesSelected,
        pickupTime: BigInt(pickupDateTime.getTime() * 1_000_000),
        deliveryTime: BigInt(deliveryDateTime.getTime() * 1_000_000),
        address: {
          street: customAddress.street,
          city: customAddress.city,
          zipcode: customAddress.zipcode,
          instructions: customAddress.instructions || undefined,
        },
        contactInfo: {
          name: userProfile?.name || '',
          phone: userProfile?.phone || '',
        },
      });

      toast.success('Order created successfully!');
      setSelectedServices(new Map());
      setPickupDate('');
      setPickupTime('');
      setDeliveryDate('');
      setDeliveryTime('');
      onSuccess?.();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create order');
    }
  };

  if (servicesLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Select Services</CardTitle>
          <CardDescription>Choose the services you need and specify quantities in kg</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {services.map((service) => {
            const isSelected = selectedServices.has(service.id);
            const data = selectedServices.get(service.id);

            return (
              <div key={service.id.toString()} className="space-y-3 rounded-lg border p-4">
                <div className="flex items-start gap-3">
                  <Checkbox
                    id={`service-${service.id}`}
                    checked={isSelected}
                    onCheckedChange={(checked) => handleServiceToggle(service.id, checked as boolean)}
                  />
                  <div className="flex-1">
                    <Label htmlFor={`service-${service.id}`} className="cursor-pointer font-semibold">
                      {service.name}
                    </Label>
                    <p className="text-sm text-muted-foreground">{service.description}</p>
                    <p className="mt-1 text-sm font-medium text-primary">${service.pricePerKg.toFixed(2)}/kg</p>
                  </div>
                </div>

                {isSelected && (
                  <div className="ml-7 space-y-3">
                    <div className="flex items-center gap-2">
                      <Label htmlFor={`quantity-${service.id}`} className="text-sm">
                        Quantity (kg):
                      </Label>
                      <Input
                        id={`quantity-${service.id}`}
                        type="number"
                        step="0.5"
                        min="0.5"
                        value={data?.quantity || 1}
                        onChange={(e) => handleQuantityChange(service.id, parseFloat(e.target.value))}
                        className="w-24"
                      />
                      <span className="text-sm text-muted-foreground">
                        = ${((data?.quantity || 1) * service.pricePerKg).toFixed(2)}
                      </span>
                    </div>
                    <Textarea
                      placeholder="Special instructions (optional)"
                      value={data?.instructions || ''}
                      onChange={(e) => handleInstructionsChange(service.id, e.target.value)}
                      rows={2}
                    />
                  </div>
                )}
              </div>
            );
          })}

          {selectedServices.size > 0 && (
            <div className="rounded-lg bg-primary/5 p-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Estimated Total:</span>
                <span className="text-2xl font-bold text-primary">${calculateTotal()}</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Schedule Pickup & Delivery
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="pickup-date">Pickup Date</Label>
              <Input
                id="pickup-date"
                type="date"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pickup-time">Pickup Time</Label>
              <Input
                id="pickup-time"
                type="time"
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="delivery-date">Delivery Date</Label>
              <Input
                id="delivery-date"
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                min={pickupDate || new Date().toISOString().split('T')[0]}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="delivery-time">Delivery Time</Label>
              <Input
                id="delivery-time"
                type="time"
                value={deliveryTime}
                onChange={(e) => setDeliveryTime(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Delivery Address
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <Checkbox
              id="use-profile-address"
              checked={useProfileAddress}
              onCheckedChange={(checked) => setUseProfileAddress(checked as boolean)}
            />
            <Label htmlFor="use-profile-address" className="cursor-pointer">
              Use my profile address
            </Label>
          </div>

          <div className="space-y-4">
            <Input
              placeholder="Street Address"
              value={customAddress.street}
              onChange={(e) => setCustomAddress({ ...customAddress, street: e.target.value })}
              disabled={useProfileAddress}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                placeholder="City"
                value={customAddress.city}
                onChange={(e) => setCustomAddress({ ...customAddress, city: e.target.value })}
                disabled={useProfileAddress}
              />
              <Input
                placeholder="Zip Code"
                value={customAddress.zipcode}
                onChange={(e) => setCustomAddress({ ...customAddress, zipcode: e.target.value })}
                disabled={useProfileAddress}
              />
            </div>
            <Textarea
              placeholder="Delivery instructions (optional)"
              value={customAddress.instructions}
              onChange={(e) => setCustomAddress({ ...customAddress, instructions: e.target.value })}
              rows={2}
              disabled={useProfileAddress}
            />
          </div>
        </CardContent>
      </Card>

      <Button type="submit" size="lg" className="w-full" disabled={createOrder.isPending}>
        {createOrder.isPending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Creating Order...
          </>
        ) : (
          'Place Order'
        )}
      </Button>
    </form>
  );
}
