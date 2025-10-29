import { Check, Package, Shield, Truck, Users } from 'lucide-react';

export default function AboutPage() {
  const features = [
    {
      icon: Package,
      title: 'Quality Products',
      description: 'Curated selection of premium items for your needs'
    },
    {
      icon: Truck,
      title: 'Fast Delivery',
      description: 'Quick and reliable shipping to your doorstep'
    },
    {
      icon: Shield,
      title: 'Secure Shopping',
      description: 'Your data and transactions are always protected'
    },
    {
      icon: Users,
      title: 'Customer Support',
      description: '24/7 support team ready to help you'
    }
  ];

  const values = [
    'Customer satisfaction is our priority',
    'High-quality products at fair prices',
    'Transparent and honest communication',
    'Sustainable and ethical practices',
    'Continuous improvement and innovation'
  ];

  return (
    <div className="min-h-screen w-full bg-background">
      <div className="container mx-auto px-4 py-12 max-w-5xl">
        {/* Hero Section */}
        <div className="space-y-4 text-center mb-16">
          <h1 className="text-4xl font-bold tracking-tight">About Us</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            We're dedicated to providing the best shopping experience with quality products and exceptional service.
          </p>
        </div>

        {/* Story Section */}
        <div className="space-y-6 mb-16">
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight">Our Story</h2>
            <div className="space-y-4 text-muted-foreground">
              <p>
                Founded with a vision to revolutionize online shopping, we've been serving customers worldwide with dedication and passion. Our journey began with a simple idea: make quality products accessible to everyone.
              </p>
              <p>
                Over the years, we've grown from a small startup to a trusted name in e-commerce, but our core values remain the same. We believe in building lasting relationships with our customers through trust, quality, and outstanding service.
              </p>
            </div>
          </div>
        </div>

        {/* Features Grid */}
        <div className="space-y-6 mb-16">
          <h2 className="text-2xl font-semibold tracking-tight">Why Choose Us</h2>
          <div className="grid sm:grid-cols-2 gap-6">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="rounded-lg border bg-card p-6 shadow-sm transition-colors hover:bg-accent"
              >
                <div className="flex items-start gap-4">
                  <div className="rounded-lg bg-primary/10 p-2">
                    <feature.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-semibold">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Values Section */}
        <div className="space-y-6 mb-16">
          <h2 className="text-2xl font-semibold tracking-tight">Our Values</h2>
          <div className="rounded-lg border bg-card p-6 shadow-sm">
            <ul className="space-y-3">
              {values.map((value, index) => (
                <li key={index} className="flex items-start gap-3">
                  <div className="rounded-full bg-primary/10 p-1 mt-0.5">
                    <Check className="h-3 w-3 text-primary" />
                  </div>
                  <span className="text-muted-foreground">{value}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Stats Section */}
        <div className="rounded-lg border bg-muted/50 p-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div className="space-y-2">
              <div className="text-3xl font-bold">10K+</div>
              <div className="text-sm text-muted-foreground">Happy Customers</div>
            </div>
            <div className="space-y-2">
              <div className="text-3xl font-bold">500+</div>
              <div className="text-sm text-muted-foreground">Products</div>
            </div>
            <div className="space-y-2">
              <div className="text-3xl font-bold">50+</div>
              <div className="text-sm text-muted-foreground">Categories</div>
            </div>
            <div className="space-y-2">
              <div className="text-3xl font-bold">24/7</div>
              <div className="text-sm text-muted-foreground">Support</div>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="mt-16 text-center space-y-4">
          <h2 className="text-2xl font-semibold tracking-tight">
            Ready to start shopping?
          </h2>
          <p className="text-muted-foreground">
            Explore our collection and find what you're looking for.
          </p>
          <div className="flex justify-center gap-4 pt-4">
            <a
              href="/shop"
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              Browse Products
            </a>
            <a
              href="/contact"
              className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-8 text-sm font-medium shadow-sm hover:bg-accent hover:text-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              Contact Us
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}