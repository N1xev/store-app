'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useCartQuery } from '@/hooks/use-cart'
import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer'
import { ShoppingCart, User, Menu, LogOut, Settings, Shield, UserPlus, X } from 'lucide-react'
import { toast } from 'sonner'
import { ThemeToggle } from '@/components/theme-toggle'

export function Navigation() {
  const { data: session } = useSession()
  const { data: cart } = useCartQuery()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [isHidden, setIsHidden] = useState(false)
  const lastScrollYRef = useRef(0)

  useEffect(() => {
    setMounted(true)
  }, [])

  const handleScroll = useCallback(() => {
    const currentScrollY = window.scrollY
    if (currentScrollY > lastScrollYRef.current && currentScrollY > 100) {
      setIsHidden(true)
    } else {
      setIsHidden(false)
    }
    lastScrollYRef.current = currentScrollY
  }, [])

  useEffect(() => {
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [handleScroll])

  const handleSignOut = async () => {
    try {
      toast.success('Logged out successfully!')
      await signOut({ 
        callbackUrl: '/',
        redirect: true 
      })
    } catch (error) {
      console.error('Logout error:', error)
      toast.error('Error logging out. Please try again.')
      // Fallback: force redirect to home page
      window.location.href = '/'
    }
  }

  // Prevent hydration mismatch by only showing cart count after mounting
  const cartItemCount = mounted ? (cart?.itemCount || 0) : 0

  return (
    <>
      {/* Header */}
      <header className={`sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur transition-transform duration-300 ${isHidden ? '-translate-y-full' : ''} md:translate-y-0`}>
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            {/* Logo */}
            <Link href="/" className="flex items-center space-x-2">
                <Image src="/llama.webp" className='rounded-md' width={40} height={40} alt="Logo"/>
              <span className="font-bold text-lg">llama Store</span>
            </Link>

            {/* Navigation */}
            <nav className="hidden md:flex items-center space-x-6">
              <Link
                href="/"
                className="text-sm font-medium transition-colors hover:text-primary duration-200"
              >
                Home
              </Link>
              <Link
                href="/shop"
                className="text-sm font-medium transition-colors hover:text-primary duration-200"
              >
                Shop
              </Link>
              <Link
                href="/categories"
                className="text-sm font-medium transition-colors hover:text-primary duration-200"
              >
                Categories
              </Link>
              <Link
                href="/about"
                className="text-sm font-medium transition-colors hover:text-primary duration-200"
              >
                About
              </Link>
              <Link
                href="/contact"
                className="text-sm font-medium transition-colors hover:text-primary duration-200"
              >
                Contact
              </Link>
            </nav>

            {/* Actions */}
            <div className="flex items-center space-x-2">
              <ThemeToggle />
              
              <Button variant="ghost" size="sm" asChild className="relative">
                <Link href="/cart">
                  <ShoppingCart className="h-4 w-4" />
                  {cartItemCount > 0 && (
                    <Badge
                      variant="default"
                      className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center text-xs p-0 min-w-5"
                    >
                      {cartItemCount > 99 ? '99+' : cartItemCount}
                    </Badge>
                  )}
                  <span className="sr-only">Cart ({cartItemCount})</span>
                </Link>
              </Button>

              {mounted && session ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="flex items-center gap-2">
                      <Avatar className="h-6 w-6">
                        <AvatarImage
                          src={session.user?.image || ''}
                          alt={session.user?.name || 'User'}
                        />
                        <AvatarFallback className="text-xs">
                          {session.user?.name?.charAt(0)?.toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <span className="hidden sm:inline text-sm font-medium">
                        {session.user?.name || 'User'}
                      </span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <div className="flex items-center gap-2 p-2">
                      <Avatar className="h-8 w-8">
                        <AvatarImage
                          src={session.user?.image || ''}
                          alt={session.user?.name || 'User'}
                        />
                        <AvatarFallback>
                          {session.user?.name?.charAt(0)?.toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{session.user?.name || 'User'}</span>
                        <span className="text-xs text-muted-foreground">{session.user?.email}</span>
                      </div>
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/profile">
                        <Settings className="h-4 w-4 mr-2" />
                        Profile
                      </Link>
                    </DropdownMenuItem>
                    {(session.user as { role?: 'USER' | 'ADMIN' })?.role === 'ADMIN' && (
                      <DropdownMenuItem asChild>
                        <Link href="/dashboard">
                          <Shield className="h-4 w-4 mr-2" />
                          Admin Dashboard
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleSignOut}>
                      <LogOut className="h-4 w-4 mr-2" />
                      Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : mounted ? (
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/login">
                      <User className="h-4 w-4 mr-2" />
                      <span className="hidden sm:inline">Login</span>
                    </Link>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/register">
                      <UserPlus className="h-4 w-4 mr-2" />
                      <span className="hidden sm:inline">Register</span>
                    </Link>
                  </Button>
                </div>
              ) : (
                // Placeholder for SSR to prevent hydration mismatch
                <div className="flex items-center gap-2">
                  <div className="w-16 h-8"></div>
                  <div className="w-20 h-8"></div>
                </div>
              )}

              {/* Mobile Navigation */}
              <div className="flex items-center gap-2 md:hidden">
                {/* Mobile Menu Button */}
                <Drawer open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                  <DrawerTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <Menu className="h-4 w-4" />
                    </Button>
                  </DrawerTrigger>
                  <DrawerContent className="max-h-[80vh]">
                    <DrawerHeader>
                      <DrawerTitle>Menu</DrawerTitle>
                    </DrawerHeader>
                    <div className="px-6 pb-6">
                      <nav className="space-y-4">
                        <Link
                          href="/"
                          className="block text-base font-medium text-foreground hover:text-primary transition-colors duration-200"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Home
                        </Link>
                        <Link
                          href="/shop"
                          className="block text-base font-medium text-foreground hover:text-primary transition-colors duration-200"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Shop
                        </Link>
                        <Link
                          href="/categories"
                          className="block text-base font-medium text-foreground hover:text-primary transition-colors duration-200"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Categories
                        </Link>
                        <Link
                          href="/about"
                          className="block text-base font-medium text-foreground hover:text-primary transition-colors duration-200"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          About
                        </Link>
                        <Link
                          href="/contact"
                          className="block text-base font-medium text-foreground hover:text-primary transition-colors duration-200"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Contact
                        </Link>
                      </nav>

                      {/* User Section */}
                      <div className="mt-6 pt-6 border-t border-border">
                        {mounted && session ? (
                          <div className="space-y-4">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-10 w-10">
                                <AvatarImage
                                  src={session.user?.image || ''}
                                  alt={session.user?.name || 'User'}
                                />
                                <AvatarFallback>
                                  {session.user?.name?.charAt(0)?.toUpperCase() || 'U'}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium">{session.user?.name || 'User'}</p>
                                <p className="text-sm text-muted-foreground">{session.user?.email}</p>
                              </div>
                            </div>
                            <div className="space-y-2">
                              <Button variant="outline" className="w-full justify-start" asChild>
                                <Link href="/profile">
                                  <Settings className="h-4 w-4 mr-2" />
                                  Profile
                                </Link>
                              </Button>
                              {(session.user as { role?: 'USER' | 'ADMIN' })?.role === 'ADMIN' && (
                                <Button variant="outline" className="w-full justify-start" asChild>
                                  <Link href="/dashboard">
                                    <Shield className="h-4 w-4 mr-2" />
                                    Admin Dashboard
                                  </Link>
                                </Button>
                              )}
                              <Button
                                variant="outline"
                                className="w-full justify-start text-destructive hover:text-destructive"
                                onClick={handleSignOut}
                              >
                                <LogOut className="h-4 w-4 mr-2" />
                                Sign Out
                              </Button>
                            </div>
                          </div>
                        ) : mounted ? (
                          <div className="space-y-3">
                            <Button variant="outline" className="w-full" asChild>
                              <Link href="/login">
                                <User className="h-4 w-4 mr-2" />
                                Login
                              </Link>
                            </Button>
                            <Button className="w-full" asChild>
                              <Link href="/register">
                                <UserPlus className="h-4 w-4 mr-2" />
                                Register
                              </Link>
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </DrawerContent>
                </Drawer>
              </div>
            </div>
          </div>
        </div>
      </header>


    </>
  )
}
