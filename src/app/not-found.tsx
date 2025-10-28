import Link from 'next/link';
import { Home, Search, FileQuestion } from 'lucide-react';
import GoBackButton from '@/components/go-back-button';

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md space-y-8">
        {/* 404 Icon */}
        <div className="flex justify-center">
          <div className="rounded-full bg-muted/50 p-6">
            <FileQuestion className="h-12 w-12 text-muted-foreground" />
          </div>
        </div>

        {/* 404 Content */}
        <div className="space-y-6 text-center">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight">
              Page not found
            </h1>
            <p className="text-muted-foreground">
              The page you're looking for doesn't exist or has been moved.
            </p>
          </div>

          {/* Large 404 Badge */}
          <div className="flex justify-center py-4">
            <div className="rounded-lg border bg-muted/30 px-6 py-3">
              <p className="text-4xl font-bold text-muted-foreground">404</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3 pt-2">
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
            >
              <Home className="h-4 w-4" />
              Back to Home
            </Link>

              <div className="flex gap-3">
                <GoBackButton />

                <Link
                  href="/search"
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md border border-input bg-background px-4 text-sm font-medium shadow-sm hover:bg-accent hover:text-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <Search className="h-4 w-4" />
                  Search
                </Link>
              </div>
          </div>

          {/* Quick Links */}
          <div className="pt-6 border-t">
            <p className="text-sm text-muted-foreground">
              Try visiting{' '}
              <Link
                href="/"
                className="font-medium text-primary underline underline-offset-4 hover:text-primary/80 transition-colors"
              >
                Home
              </Link>
              {', '}
              <Link
                href="/about"
                className="font-medium text-primary underline underline-offset-4 hover:text-primary/80 transition-colors"
              >
                About
              </Link>
              {', or '}
              <Link
                href="/contact"
                className="font-medium text-primary underline underline-offset-4 hover:text-primary/80 transition-colors"
              >
                Contact
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}