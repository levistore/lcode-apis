"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { User, Mail, ShieldAlert, Calendar, LogOut, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { api as apiHelper } from "@/lib/api"
import { Badge } from "@/components/ui/badge"

interface UserProfile {
  id: string
  username: string
  email: string
  role: string
}

export default function AccountPage() {
  const router = useRouter()
  const [profile, setProfile] = React.useState<UserProfile | null>(null)
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    const token = window.localStorage.getItem("token")
    if (!token) {
      router.push("/login")
      return
    }

    apiHelper.request("/api/auth/me")
      .then(res => {
        if (res.success) setProfile(res.data)
      })
      .catch(() => {
        window.localStorage.removeItem("token")
        router.push("/login")
      })
      .finally(() => setLoading(false))
  }, [router])

  const handleLogout = () => {
    window.localStorage.removeItem("token")
    router.push("/login")
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-muted/20">
        <span className="text-muted-foreground">Loading account profile...</span>
      </div>
    )
  }

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-12 bg-muted/20">
      <Card className="w-full max-w-md border-border bg-background">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-2">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary border border-primary/20">
              <User className="h-8 w-8 stroke-[1.5]" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">Account Profile</CardTitle>
          <CardDescription>View your profile details and role clearance</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3.5">
            {/* Username row */}
            <div className="flex items-center justify-between p-3 rounded-md bg-muted/40 border border-border">
              <div className="flex items-center space-x-2.5">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-semibold">Username</span>
              </div>
              <span className="text-sm font-medium text-foreground">{profile?.username}</span>
            </div>

            {/* Email row */}
            <div className="flex items-center justify-between p-3 rounded-md bg-muted/40 border border-border">
              <div className="flex items-center space-x-2.5">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-semibold">Email</span>
              </div>
              <span className="text-sm font-medium text-foreground">{profile?.email}</span>
            </div>

            {/* Role Clearance Row */}
            <div className="flex items-center justify-between p-3 rounded-md bg-muted/40 border border-border">
              <div className="flex items-center space-x-2.5">
                <ShieldAlert className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-semibold">Role Level</span>
              </div>
              <Badge className="bg-primary text-primary-foreground font-semibold px-2 py-0.5 text-xs">
                {profile?.role}
              </Badge>
            </div>

            {/* Status row */}
            <div className="flex items-center justify-between p-3 rounded-md bg-muted/40 border border-border">
              <div className="flex items-center space-x-2.5">
                <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-semibold">Account Status</span>
              </div>
              <span className="text-sm font-medium text-green-500">Active</span>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col border-t border-border pt-4">
          <Button variant="outline" size="lg" onClick={handleLogout} className="w-full border-border text-destructive hover:bg-destructive/10 hover:text-destructive">
            <LogOut className="h-4 w-4 mr-2" />
            <span>Sign Out</span>
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
