"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { Sun, Moon, LogOut, User, Menu, X, Terminal, Code, LayoutDashboard } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { api } from "@/lib/api"

export function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  const [token, setToken] = React.useState<string | null>(null)
  const [userRole, setUserRole] = React.useState<string | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
    const storedToken = window.localStorage.getItem("token")
    setToken(storedToken)
    
    if (storedToken) {
      // Decode simple JWT payload to get role if needed, or fetch profile
      // Let's just fetch role from localStorage if we saved it there or parse it.
      // We can also fetch the user role dynamically from '/api/auth/me'
      api.request("/api/auth/me")
      .then(res => {
        if (res.success) {
          setUserRole(res.data.role)
        }
      })
      .catch(() => {})
    }
  }, [pathname])

  const handleLogout = () => {
    window.localStorage.removeItem("token")
    setToken(null)
    setUserRole(null)
    router.push("/")
  }

  if (!mounted) return null

  const isLinkActive = (path: string) => pathname === path

  const navLinks = [
    { name: "Home", href: "/" },
    { name: "Docs", href: "/docs" },
    { name: "APIs", href: "/apis" },
    { name: "Playground", href: "/playground" },
  ]

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur-md">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
        {/* LOGO */}
        <Link href="/" className="flex items-center space-x-2 font-bold text-xl text-primary transition-opacity hover:opacity-90">
          <Terminal className="h-6 w-6 stroke-[2.5]" />
          <span>Lcode Apis</span>
        </Link>

        {/* DESKTOP NAV LINKS */}
        <nav className="hidden md:flex space-x-6 text-sm font-medium">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              href={link.href}
              className={`transition-colors hover:text-primary ${
                isLinkActive(link.href) ? "text-primary font-semibold" : "text-muted-foreground"
              }`}
            >
              {link.name}
            </Link>
          ))}
          {token && (
            <Link
              href="/dashboard"
              className={`transition-colors hover:text-primary ${
                isLinkActive("/dashboard") ? "text-primary font-semibold" : "text-muted-foreground"
              }`}
            >
              Dashboard
            </Link>
          )}
        </nav>

        {/* RIGHT SIDE BUTTONS */}
        <div className="hidden md:flex items-center space-x-3">
          {/* THEME TOGGLE */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="text-muted-foreground hover:text-primary"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          {token ? (
            <div className="flex items-center space-x-2">
              <Link 
                href="/account" 
                className={buttonVariants({ variant: "ghost", size: "sm", className: "hover:text-primary flex items-center space-x-1" })}
              >
                <User className="h-4 w-4" />
                <span>Account</span>
              </Link>
              <Button variant="outline" size="sm" onClick={handleLogout} className="border-border hover:bg-destructive/10 hover:text-destructive">
                <LogOut className="h-4 w-4 mr-1" />
                <span>Logout</span>
              </Button>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <Link 
                href="/login" 
                className={buttonVariants({ variant: "ghost", size: "sm", className: "hover:text-primary" })}
              >
                Login
              </Link>
              <Link 
                href="/register" 
                className={buttonVariants({ variant: "default", size: "sm" })}
              >
                Register
              </Link>
            </div>
          )}
        </div>

        {/* MOBILE MENU TOGGLE */}
        <div className="flex items-center space-x-2 md:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="text-muted-foreground hover:text-primary"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="text-muted-foreground"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </Button>
        </div>
      </div>

      {/* MOBILE NAV MENU */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-border bg-background px-4 py-4 space-y-3">
          <nav className="flex flex-col space-y-3 text-sm font-medium">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`transition-colors hover:text-primary ${
                  isLinkActive(link.href) ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {link.name}
              </Link>
            ))}
            {token && (
              <Link
                href="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className={`transition-colors hover:text-primary ${
                  isLinkActive("/dashboard") ? "text-primary" : "text-muted-foreground"
                }`}
              >
                Dashboard
              </Link>
            )}
            {token && (
              <Link
                href="/account"
                onClick={() => setMobileMenuOpen(false)}
                className={`transition-colors hover:text-primary ${
                  isLinkActive("/account") ? "text-primary" : "text-muted-foreground"
                }`}
              >
                Account
              </Link>
            )}
          </nav>
          <div className="border-t border-border pt-3">
            {token ? (
              <Button variant="outline" size="sm" onClick={handleLogout} className="w-full justify-start text-destructive hover:bg-destructive/10">
                <LogOut className="h-4 w-4 mr-2" />
                <span>Logout</span>
              </Button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link 
                  href="/login" 
                  onClick={() => setMobileMenuOpen(false)}
                  className={buttonVariants({ variant: "ghost", size: "sm", className: "w-full text-center" })}
                >
                  Login
                </Link>
                <Link 
                  href="/register" 
                  onClick={() => setMobileMenuOpen(false)}
                  className={buttonVariants({ variant: "default", size: "sm", className: "w-full text-center" })}
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
