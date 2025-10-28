import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Mail, Phone, MapPin, Send, Globe, MessageCircle, Camera, Play } from 'lucide-react'

export function Footer() {
  return (
    <footer className="bg-card text-card-foreground border-t border-border">
      {/* Newsletter Section */}
      {/* <div className="border-b border-border">
        <div className="container mx-auto px-4 py-12">
          <div className="max-w-4xl mx-auto text-center">
            <h3 className="text-2xl font-bold mb-4 text-foreground">Stay Updated with Latest Fashion</h3>
            <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">
              Subscribe to our newsletter and be the first to know about new arrivals, exclusive offers, and fashion tips from Ibtisam Fashion.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
              <div className="relative flex-1">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <input
                  type="email"
                  placeholder="Enter your email address"
                  className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>
              <Button className="bg-primary hover:bg-primary/90 text-primary-foreground px-6">
                <Send className="h-4 w-4 mr-2" />
                Subscribe
              </Button>
            </div>
          </div>
        </div>
      </div> */}

      {/* Main Footer Content */}
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <div className="lg:col-span-1">
            <div className="flex items-center space-x-2 mb-6">
              <div className="bg-primary text-primary-foreground flex size-10 items-center justify-center rounded-md">
                <span className="font-bold text-lg">IB</span>
              </div>
              <span className="font-bold text-xl text-foreground">Ibtisam Fashion</span>
            </div>
            <p className="text-muted-foreground mb-6 leading-relaxed">
              Your premier destination for premium fashion and style. We curate the finest pieces to help you express your unique personality.
            </p>

            {/* Contact Info */}
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Mail className="h-4 w-4 text-primary" />
                <span>info@ibtisamfashion.com</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Phone className="h-4 w-4 text-primary" />
                <span>+1 (555) 123-4567</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 text-primary" />
                <span>123 Fashion Street, Style City, SC 12345</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold text-lg mb-6 text-foreground">Quick Links</h4>
            <ul className="space-y-3">
              <li>
                <Link href="/" className="text-muted-foreground hover:text-primary transition-colors duration-200">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/shop" className="text-muted-foreground hover:text-primary transition-colors duration-200">
                  Shop All
                </Link>
              </li>
              <li>
                <Link href="/categories" className="text-muted-foreground hover:text-primary transition-colors duration-200">
                  Categories
                </Link>
              </li>
              <li>
                <Link href="/cart" className="text-muted-foreground hover:text-primary transition-colors duration-200">
                  Shopping Cart
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h4 className="font-semibold text-lg mb-6 text-foreground">Customer Service</h4>
            <ul className="space-y-3">
              <li>
                <Link href="/profile" className="text-muted-foreground hover:text-primary transition-colors duration-200">
                  My Account
                </Link>
              </li>
              <li>
                <a href="#" className="text-muted-foreground hover:text-primary transition-colors duration-200">
                  Contact Us
                </a>
              </li>
              <li>
                <a href="#" className="text-muted-foreground hover:text-primary transition-colors duration-200">
                  Size Guide
                </a>
              </li>
              <li>
                <a href="#" className="text-muted-foreground hover:text-primary transition-colors duration-200">
                  Shipping & Returns
                </a>
              </li>
              <li>
                <a href="#" className="text-muted-foreground hover:text-primary transition-colors duration-200">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          {/* Legal & Social */}
          <div>
            <h4 className="font-semibold text-lg mb-6 text-foreground">Connect With Us</h4>

            {/* Social Media Icons */}
            <div className="flex gap-4 mb-6">
              <a
                href="#"
                className="bg-muted hover:bg-primary p-3 rounded-full transition-colors duration-200 group"
                aria-label="Facebook"
              >
                <Globe className="h-5 w-5 text-muted-foreground group-hover:text-primary-foreground" />
              </a>
              <a
                href="#"
                className="bg-muted hover:bg-primary p-3 rounded-full transition-colors duration-200 group"
                aria-label="Instagram"
              >
                <Camera className="h-5 w-5 text-muted-foreground group-hover:text-primary-foreground" />
              </a>
              <a
                href="#"
                className="bg-muted hover:bg-primary p-3 rounded-full transition-colors duration-200 group"
                aria-label="Twitter"
              >
                <MessageCircle className="h-5 w-5 text-muted-foreground group-hover:text-primary-foreground" />
              </a>
              <a
                href="#"
                className="bg-muted hover:bg-primary p-3 rounded-full transition-colors duration-200 group"
                aria-label="YouTube"
              >
                <Play className="h-5 w-5 text-muted-foreground group-hover:text-primary-foreground" />
              </a>
            </div>

            {/* Legal Links */}
            <ul className="space-y-3">
              <li>
                <a href="#" className="text-muted-foreground hover:text-primary transition-colors duration-200">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="#" className="text-muted-foreground hover:text-primary transition-colors duration-200">
                  Terms of Service
                </a>
              </li>
              <li>
                <a href="#" className="text-muted-foreground hover:text-primary transition-colors duration-200">
                  Cookie Policy
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-border">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-muted-foreground text-sm">
              &copy; 2024 Ibtisam Fashion Designer. All rights reserved.
            </p>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <span>Secure payments powered by Stripe</span>
              <span>•</span>
              <span>Free shipping on orders over $100</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
