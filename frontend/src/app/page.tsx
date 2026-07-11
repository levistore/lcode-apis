"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRight, Activity, Users, Layers, ShieldCheck, Cpu } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"

export default function Home() {
  const [stats, setStats] = React.useState({
    totalUser: 0,
    totalApi: 0,
    totalRequest: 0,
  })
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    api.request("/api/user/global-stats")
      .then((res) => {
        if (res.success) {
          setStats(res.data)
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="flex flex-col flex-1">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden py-20 lg:py-32 bg-linear-to-b from-background to-muted/30">
        <div className="container mx-auto px-4 md:px-6 text-center max-w-4xl">
          <div className="inline-flex items-center space-x-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary mb-6 animate-pulse">
            <Cpu className="h-3 w-3" />
            <span>High Performance API Provider Platform</span>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl mb-6 bg-linear-to-r from-foreground via-foreground to-primary bg-clip-text text-transparent">
            Power Your Applications with <span className="text-primary font-bold">Lcode Apis</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            Access secure, reliable, and scalable API services instantly. Get high performance endpoints optimized for speed and maximum uptime.
          </p>
          <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
            <Link 
            href="/docs" 
            className={buttonVariants({ size: "lg", className: "flex items-center space-x-2" })}
          >
            <span>Browse Docs</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link 
            href="/register"
            className={buttonVariants({ size: "lg", variant: "outline" })}
          >
            Create Free Account
          </Link>
          </div>
        </div>
      </section>

      {/* STATISTICS */}
      <section className="py-12 border-y border-border bg-background">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-5xl mx-auto">
            <div className="flex flex-col items-center justify-center p-6 text-center border-r border-border last:border-0 md:border-r">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-1">Server Status</span>
              <div className="flex items-center space-x-2 text-2xl font-bold text-success text-green-500">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                </span>
                <span>Active</span>
              </div>
            </div>
            <div className="flex flex-col items-center justify-center p-6 text-center border-r border-border last:border-0 md:border-r">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-1">Total Users</span>
              <span className="text-3xl font-extrabold text-foreground">
                {loading ? "-" : stats.totalUser}
              </span>
            </div>
            <div className="flex flex-col items-center justify-center p-6 text-center border-r border-border last:border-0 md:border-r">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-1">Total APIs</span>
              <span className="text-3xl font-extrabold text-foreground">
                {loading ? "-" : stats.totalApi}
              </span>
            </div>
            <div className="flex flex-col items-center justify-center p-6 text-center">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-1">Requests Logs</span>
              <span className="text-3xl font-extrabold text-foreground">
                {loading ? "-" : stats.totalRequest}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* CORE FEATURES */}
      <section className="py-20 bg-muted/20">
        <div className="container mx-auto px-4 md:px-6 max-w-5xl">
          <h2 className="text-2xl md:text-3xl font-bold text-center tracking-tight mb-12">
            Why Choose Lcode Apis
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="bg-background border-border">
              <CardHeader>
                <Activity className="h-10 w-10 text-primary mb-3 stroke-[1.5]" />
                <CardTitle>Lightning Fast Latency</CardTitle>
                <CardDescription>
                  Endpoints optimized for sub-100ms response times globally.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="bg-background border-border">
              <CardHeader>
                <ShieldCheck className="h-10 w-10 text-primary mb-3 stroke-[1.5]" />
                <CardTitle>Developer Security</CardTitle>
                <CardDescription>
                  Protected by Helmet, CORS configurations, and API key restrictions.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="bg-background border-border">
              <CardHeader>
                <Layers className="h-10 w-10 text-primary mb-3 stroke-[1.5]" />
                <CardTitle>Clean Management</CardTitle>
                <CardDescription>
                  Interactive developer playgrounds and direct cURL code generation.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-border py-8 bg-background mt-auto">
        <div className="container mx-auto px-4 md:px-6 flex flex-col sm:flex-row items-center justify-between text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Lcode Apis. All rights reserved.</p>
          <div className="flex space-x-4 mt-4 sm:mt-0">
            <Link href="/docs" className="hover:text-primary">Docs</Link>
            <Link href="/apis" className="hover:text-primary">APIs</Link>
            <Link href="/playground" className="hover:text-primary">Playground</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
