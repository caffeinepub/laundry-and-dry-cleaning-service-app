import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles, Clock, Truck, Shield, CheckCircle } from 'lucide-react';

export default function LandingPage() {
  const { login, loginStatus } = useInternetIdentity();

  const handleLogin = async () => {
    try {
      await login();
    } catch (error: any) {
      console.error('Login error:', error);
    }
  };

  return (
    <div className="container py-12">
      {/* Hero Section */}
      <section className="mb-16 text-center">
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="flex justify-center">
            <img
              src="/assets/generated/laundry-facility.dim_800x600.jpg"
              alt="Modern laundry facility"
              className="h-64 w-full rounded-2xl object-cover shadow-lg"
            />
          </div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
            Professional Laundry & Dry Cleaning
            <span className="block text-primary">At Your Doorstep</span>
          </h1>
          <p className="text-lg text-muted-foreground">
            Experience hassle-free laundry service with pickup and delivery. Quality care for your clothes,
            convenience for your life.
          </p>
          <Button
            size="lg"
            onClick={handleLogin}
            disabled={loginStatus === 'logging-in'}
            className="gap-2 text-lg"
          >
            <Sparkles className="h-5 w-5" />
            {loginStatus === 'logging-in' ? 'Logging in...' : 'Get Started'}
          </Button>
        </div>
      </section>

      {/* Features Section */}
      <section className="mb-16">
        <h2 className="mb-8 text-center text-3xl font-bold">Why Choose FreshPress?</h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader>
              <Clock className="mb-2 h-10 w-10 text-primary" />
              <CardTitle>Fast Service</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Same-day and express services available. Get your clothes back when you need them.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Truck className="mb-2 h-10 w-10 text-primary" />
              <CardTitle>Free Pickup & Delivery</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Schedule convenient pickup and delivery times that work with your schedule.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Shield className="mb-2 h-10 w-10 text-primary" />
              <CardTitle>Quality Guaranteed</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Professional care for all fabric types. Your satisfaction is our priority.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CheckCircle className="mb-2 h-10 w-10 text-primary" />
              <CardTitle>Easy Tracking</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Track your order status in real-time from pickup to delivery.
              </CardDescription>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Services Section */}
      <section className="mb-16">
        <h2 className="mb-8 text-center text-3xl font-bold">Our Services</h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <div className="aspect-video overflow-hidden rounded-t-lg">
              <img
                src="/assets/generated/laundry-worker.dim_300x400.jpg"
                alt="Laundry service"
                className="h-full w-full object-cover"
              />
            </div>
            <CardHeader>
              <CardTitle>Laundry Service</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Professional washing and drying for everyday clothes. Starting at $2.50/kg.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <div className="aspect-video overflow-hidden rounded-t-lg">
              <img
                src="/assets/generated/ironing-service.dim_400x300.jpg"
                alt="Ironing service"
                className="h-full w-full object-cover"
              />
            </div>
            <CardHeader>
              <CardTitle>Dry Cleaning</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Specialized care for delicate fabrics and formal wear. Starting at $5.00/kg.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <div className="aspect-video overflow-hidden rounded-t-lg">
              <img
                src="/assets/generated/delivery-van.dim_600x400.jpg"
                alt="Express delivery"
                className="h-full w-full object-cover"
              />
            </div>
            <CardHeader>
              <CardTitle>Express Service</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Same-day service for urgent needs. Get your clothes back in hours.
              </CardDescription>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CTA Section */}
      <section className="rounded-2xl bg-primary/5 p-8 text-center">
        <h2 className="mb-4 text-3xl font-bold">Ready to Experience the Difference?</h2>
        <p className="mb-6 text-lg text-muted-foreground">
          Join thousands of satisfied customers who trust FreshPress with their laundry needs.
        </p>
        <Button size="lg" onClick={handleLogin} disabled={loginStatus === 'logging-in'} className="gap-2">
          <Sparkles className="h-5 w-5" />
          {loginStatus === 'logging-in' ? 'Logging in...' : 'Start Your First Order'}
        </Button>
      </section>
    </div>
  );
}
