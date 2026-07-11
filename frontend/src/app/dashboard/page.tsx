"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { 
  Key, Shield, Settings, Users, Folder, Link2, 
  Activity, Trash2, ShieldAlert, Check, Plus, 
  RotateCw, ToggleLeft, ToggleRight, Loader2, AlertCircle, Terminal 
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { api as apiHelper } from "@/lib/api"

interface UserProfile {
  id: string
  username: string
  email: string
  role: string
}

interface ApiKey {
  id: string
  key: string
  requests: number
  isActive: boolean
  createdAt: string
  user?: { username: string; email: string }
}

interface AdminStats {
  totalUsers: number
  suspendedUsers: number
  activeUsers: number
  totalApiKeys: number
  totalRequestLogs: number
  totalCategories: number
  totalEndpoints: number
  statusCodes: { statusCode: number; count: number }[]
  popularEndpoints: { path: string; method: string; count: number }[]
}

interface UserListItem {
  id: string
  username: string
  email: string
  isSuspended: boolean
  role: { id: string; name: string }
  _count: { apiKeys: number; requestLogs: number }
}

interface Category {
  id: string
  name: string
  endpoints?: any[]
}

interface Endpoint {
  id: string
  name: string
  path: string
  method: string
  isActive: boolean
  categoryId: string
  category: { name: string }
}

interface RequestLog {
  id: string
  ip: string
  method: string
  path: string
  statusCode: number
  duration: number
  createdAt: string
  user?: { username: string; email: string }
  apiKey?: string
}

export default function DashboardPage() {
  const router = useRouter()
  const [profile, setProfile] = React.useState<UserProfile | null>(null)
  const [userStats, setUserStats] = React.useState({ totalKeys: 0, totalRequest: 0 })
  const [keys, setKeys] = React.useState<ApiKey[]>([])
  
  // Admin Lists
  const [adminStats, setAdminStats] = React.useState<AdminStats | null>(null)
  const [usersList, setUsersList] = React.useState<UserListItem[]>([])
  const [categories, setCategories] = React.useState<Category[]>([])
  const [endpoints, setEndpoints] = React.useState<Endpoint[]>([])
  const [globalKeys, setGlobalKeys] = React.useState<ApiKey[]>([])
  const [logs, setLogs] = React.useState<RequestLog[]>([])

  // Modal / Form States
  const [categoryName, setCategoryName] = React.useState("")
  const [editCategoryId, setEditCategoryId] = React.useState("")
  const [catDialogOpen, setCatDialogOpen] = React.useState(false)

  const [endpointName, setEndpointName] = React.useState("")
  const [endpointPath, setEndpointPath] = React.useState("")
  const [endpointMethod, setEndpointMethod] = React.useState("GET")
  const [endpointCategoryId, setEndpointCategoryId] = React.useState("")
  const [editEndpointId, setEditEndpointId] = React.useState("")
  const [endDialogOpen, setEndDialogOpen] = React.useState(false)

  // Loading States
  const [loading, setLoading] = React.useState(true)
  const [keysLoading, setKeysLoading] = React.useState(false)

  React.useEffect(() => {
    const token = window.localStorage.getItem("token")
    if (!token) {
      router.push("/login")
      return
    }

    const loadData = async () => {
      try {
        // Fetch base profile
        const profRes = await apiHelper.request("/api/auth/me")
        if (profRes.success) {
          setProfile(profRes.data)
          
          // Fetch base dashboard stats
          const statsRes = await apiHelper.request("/api/user/stats")
          if (statsRes.success) setUserStats(statsRes.data)

          // Fetch user keys
          const keysRes = await apiHelper.request("/api/keys")
          if (keysRes.success) setKeys(keysRes.data)

          // If Admin/Super Admin, fetch admin lists
          if (profRes.data.role === "Admin" || profRes.data.role === "Super Admin") {
            loadAdminConsole()
          }
        }
      } catch (err) {
        window.localStorage.removeItem("token")
        router.push("/login")
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [router])

  const loadAdminConsole = async () => {
    try {
      const [stats, users, cats, ends, keysG, logsG] = await Promise.all([
        apiHelper.request("/api/admin/stats"),
        apiHelper.request("/api/admin/users"),
        apiHelper.request("/api/categories"),
        apiHelper.request("/api/endpoints"),
        apiHelper.request("/api/admin/keys"),
        apiHelper.request("/api/admin/logs")
      ])

      if (stats.success) setAdminStats(stats.data)
      if (users.success) setUsersList(users.data)
      if (cats.success) setCategories(cats.data)
      if (ends.success) setEndpoints(ends.data)
      if (keysG.success) setGlobalKeys(keysG.data)
      if (logsG.success) setLogs(logsG.data.logs)
    } catch (err) {
      console.error("Failed to load admin logs", err)
    }
  }

  // --- USER API KEY MUTATIONS ---
  const handleGenerateKey = async () => {
    setKeysLoading(true)
    try {
      const res = await apiHelper.request("/api/keys", { method: "POST" })
      if (res.success) {
        // Reload keys & stats
        const keysRes = await apiHelper.request("/api/keys")
        if (keysRes.success) setKeys(keysRes.data)
        const statsRes = await apiHelper.request("/api/user/stats")
        if (statsRes.success) setUserStats(statsRes.data)
      }
    } catch (err: any) {
      alert("Error: " + err.message)
    } finally {
      setKeysLoading(false)
    }
  }

  const handleToggleKey = async (id: string, isActive: boolean) => {
    try {
      await apiHelper.request(`/api/keys/${id}/toggle`, {
        method: "PATCH",
        body: JSON.stringify({ isActive })
      })
      const keysRes = await apiHelper.request("/api/keys")
      if (keysRes.success) setKeys(keysRes.data)
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleDeleteKey = async (id: string) => {
    if (confirm("Delete this key? All application integrations using it will break.")) {
      try {
        await apiHelper.request(`/api/keys/${id}`, { method: "DELETE" })
        const keysRes = await apiHelper.request("/api/keys")
        if (keysRes.success) setKeys(keysRes.data)
        const statsRes = await apiHelper.request("/api/user/stats")
        if (statsRes.success) setUserStats(statsRes.data)
      } catch (err: any) {
        alert(err.message)
      }
    }
  }

  const handleRegenerateKey = async (id: string) => {
    if (confirm("Regenerate key? The old key will immediately become invalid.")) {
      try {
        await apiHelper.request(`/api/keys/${id}/regenerate`, { method: "PATCH" })
        const keysRes = await apiHelper.request("/api/keys")
        if (keysRes.success) setKeys(keysRes.data)
      } catch (err: any) {
        alert(err.message)
      }
    }
  }

  // --- ADMIN ACTIONS ---
  const handleToggleUserSuspend = async (id: string, isSuspended: boolean) => {
    try {
      await apiHelper.request(`/api/admin/users/${id}/suspend`, {
        method: "PATCH",
        body: JSON.stringify({ isSuspended })
      })
      loadAdminConsole()
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleDeleteUser = async (id: string) => {
    if (confirm("Delete user account? All keys and requests will be erased.")) {
      try {
        await apiHelper.request(`/api/admin/users/${id}`, { method: "DELETE" })
        loadAdminConsole()
      } catch (err: any) {
        alert(err.message)
      }
    }
  }

  const handleChangeUserRole = async (id: string, roleName: string) => {
    try {
      await apiHelper.request(`/api/admin/users/${id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ roleName })
      })
      loadAdminConsole()
    } catch (err: any) {
      alert(err.message)
    }
  }

  // --- CATEGORY CRUD ---
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editCategoryId) {
        await apiHelper.request(`/api/categories/${editCategoryId}`, {
          method: "PUT",
          body: JSON.stringify({ name: categoryName })
        })
      } else {
        await apiHelper.request("/api/categories", {
          method: "POST",
          body: JSON.stringify({ name: categoryName })
        })
      }
      setCategoryName("")
      setEditCategoryId("")
      setCatDialogOpen(false)
      loadAdminConsole()
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleDeleteCategory = async (id: string) => {
    if (confirm("Delete category? All endpoints inside it will be cascaded.")) {
      try {
        await apiHelper.request(`/api/categories/${id}`, { method: "DELETE" })
        loadAdminConsole()
      } catch (err: any) {
        alert(err.message)
      }
    }
  }

  // --- ENDPOINT CRUD ---
  const handleSaveEndpoint = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const payload = {
        name: endpointName,
        path: endpointPath,
        method: endpointMethod,
        categoryId: endpointCategoryId
      }

      if (editEndpointId) {
        await apiHelper.request(`/api/endpoints/${editEndpointId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        })
      } else {
        await apiHelper.request("/api/endpoints", {
          method: "POST",
          body: JSON.stringify(payload)
        })
      }
      setEndpointName("")
      setEndpointPath("")
      setEndpointCategoryId("")
      setEditEndpointId("")
      setEndDialogOpen(false)
      loadAdminConsole()
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleToggleEndpoint = async (id: string, isActive: boolean) => {
    try {
      await apiHelper.request(`/api/endpoints/${id}/toggle`, {
        method: "PATCH",
        body: JSON.stringify({ isActive })
      })
      loadAdminConsole()
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleDeleteEndpoint = async (id: string) => {
    if (confirm("Delete endpoint?")) {
      try {
        await apiHelper.request(`/api/endpoints/${id}`, { method: "DELETE" })
        loadAdminConsole()
      } catch (err: any) {
        alert(err.message)
      }
    }
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-muted/20">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
        <span className="ml-2 text-muted-foreground">Loading dashboard...</span>
      </div>
    )
  }

  const isAdmin = profile?.role === "Admin" || profile?.role === "Super Admin"

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl flex-1 flex flex-col space-y-8">
      {/* HEADER ROW */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Console Dashboard</h1>
          <p className="text-muted-foreground mt-1">Manage API keys, quotas, and admin settings</p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge className="bg-primary text-primary-foreground font-semibold px-2.5 py-0.5 text-sm uppercase">
            {profile?.role} Clearance
          </Badge>
        </div>
      </div>

      <Tabs defaultValue="user-console" className="w-full space-y-6">
        <div className="flex items-center justify-between">
          <TabsList className="bg-muted border border-border">
            <TabsTrigger value="user-console" className="text-sm data-[state=active]:bg-background flex items-center space-x-1.5">
              <Key className="h-4 w-4" />
              <span>Developer Keys</span>
            </TabsTrigger>
            {isAdmin && (
              <TabsTrigger value="admin-console" className="text-sm data-[state=active]:bg-background flex items-center space-x-1.5">
                <Settings className="h-4 w-4" />
                <span>Admin Console</span>
              </TabsTrigger>
            )}
          </TabsList>
        </div>

        {/* DEVELOPER / USER TAB */}
        <TabsContent value="user-console" className="space-y-6 animate-in fade-in duration-200">
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold uppercase text-muted-foreground tracking-wider">Account Holder</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold">{profile?.username}</div>
                <div className="text-xs text-muted-foreground truncate">{profile?.email}</div>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold uppercase text-muted-foreground tracking-wider">Your API Keys</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{userStats.totalKeys}</div>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold uppercase text-muted-foreground tracking-wider">Quota Consumed</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-primary">{userStats.totalRequest}</div>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row justify-between items-center space-y-0 border-b border-border pb-4">
              <div>
                <CardTitle className="text-lg">My API Access Keys</CardTitle>
                <CardDescription>Generate keys to authorize requests from your applications</CardDescription>
              </div>
              <Button onClick={handleGenerateKey} disabled={keysLoading} className="h-9">
                {keysLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 mr-1.5" />}
                <span>Generate Key</span>
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead>API Key</TableHead>
                    <TableHead className="w-[100px]">Hits</TableHead>
                    <TableHead className="w-[100px]">Status</TableHead>
                    <TableHead className="w-[120px]">Created</TableHead>
                    <TableHead className="w-[200px] text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {keys.map((key) => (
                    <TableRow key={key.id} className="border-border">
                      <TableCell className="font-mono text-xs select-all">{key.key}</TableCell>
                      <TableCell>{key.requests}</TableCell>
                      <TableCell>
                        <Badge className={key.isActive ? "bg-green-500/10 text-green-500 border border-green-500/20 text-[10px]" : "bg-red-500/10 text-red-500 border border-red-500/20 text-[10px]"}>
                          {key.isActive ? "Active" : "Disabled"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(key.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleToggleKey(key.id, !key.isActive)}
                          className="h-7 border-border hover:bg-primary/5 hover:text-primary text-[11px]"
                        >
                          {key.isActive ? "Disable" : "Enable"}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRegenerateKey(key.id)}
                          className="h-7 border-border text-[11px]"
                        >
                          <RotateCw className="h-3 w-3 mr-1" />
                          <span>Rotate</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteKey(key.id)}
                          className="h-7 text-destructive hover:bg-destructive/10 text-[11px]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {keys.length === 0 && (
                    <TableRow className="border-border hover:bg-transparent">
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground text-sm">
                        You have not generated any API Keys yet. Click Generate Key above to create one.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ADMIN TAB */}
        {isAdmin && (
          <TabsContent value="admin-console" className="animate-in fade-in duration-200">
            <Tabs defaultValue="stats" className="w-full grid md:grid-cols-12 gap-8">
              {/* SIDEBAR NESTED NAVIGATION */}
              <aside className="md:col-span-3 flex flex-col space-y-1">
                <TabsList className="flex flex-col bg-muted/30 border border-border p-2 rounded-lg gap-1.5 h-auto w-full items-stretch">
                  <TabsTrigger value="stats" className="justify-start text-xs data-[state=active]:bg-background py-2 flex items-center space-x-2">
                    <Activity className="h-4 w-4" />
                    <span>System Analytics</span>
                  </TabsTrigger>
                  <TabsTrigger value="users" className="justify-start text-xs data-[state=active]:bg-background py-2 flex items-center space-x-2">
                    <Users className="h-4 w-4" />
                    <span>User Accounts</span>
                  </TabsTrigger>
                  <TabsTrigger value="categories" className="justify-start text-xs data-[state=active]:bg-background py-2 flex items-center space-x-2">
                    <Folder className="h-4 w-4" />
                    <span>API Categories</span>
                  </TabsTrigger>
                  <TabsTrigger value="endpoints" className="justify-start text-xs data-[state=active]:bg-background py-2 flex items-center space-x-2">
                    <Link2 className="h-4 w-4" />
                    <span>API Endpoints</span>
                  </TabsTrigger>
                  <TabsTrigger value="logs" className="justify-start text-xs data-[state=active]:bg-background py-2 flex items-center space-x-2">
                    <Terminal className="h-4 w-4" />
                    <span>Traffic Logs</span>
                  </TabsTrigger>
                </TabsList>
              </aside>

              {/* NESTED CONTENT PANELS */}
              <div className="md:col-span-9 space-y-6">
                
                {/* ADMIN STATS */}
                <TabsContent value="stats" className="space-y-6 m-0">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card className="border-border bg-card">
                      <CardHeader className="p-4 pb-2">
                        <CardTitle className="text-xs uppercase text-muted-foreground">Total Users</CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 pt-0 text-2xl font-bold">{adminStats?.totalUsers}</CardContent>
                    </Card>
                    <Card className="border-border bg-card">
                      <CardHeader className="p-4 pb-2">
                        <CardTitle className="text-xs uppercase text-muted-foreground">Suspended</CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 pt-0 text-2xl font-bold text-destructive">{adminStats?.suspendedUsers}</CardContent>
                    </Card>
                    <Card className="border-border bg-card">
                      <CardHeader className="p-4 pb-2">
                        <CardTitle className="text-xs uppercase text-muted-foreground">Total Keys</CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 pt-0 text-2xl font-bold">{adminStats?.totalApiKeys}</CardContent>
                    </Card>
                    <Card className="border-border bg-card">
                      <CardHeader className="p-4 pb-2">
                        <CardTitle className="text-xs uppercase text-muted-foreground">Total Requests</CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 pt-0 text-2xl font-bold text-primary">{adminStats?.totalRequestLogs}</CardContent>
                    </Card>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    {/* Popular Endpoints */}
                    <Card className="border-border bg-card">
                      <CardHeader className="border-b border-border pb-4">
                        <CardTitle className="text-sm font-semibold">Popular Paths</CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        <Table>
                          <TableHeader className="bg-muted/10">
                            <TableRow className="hover:bg-transparent border-border">
                              <TableHead>Method</TableHead>
                              <TableHead>Path</TableHead>
                              <TableHead className="text-right">Hits</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {adminStats?.popularEndpoints.map((e, index) => (
                              <TableRow key={index} className="border-border">
                                <TableCell>
                                  <Badge className={e.method === "GET" ? "bg-green-500/10 text-green-500 text-[9px]" : "bg-primary/10 text-primary text-[9px]"}>{e.method}</Badge>
                                </TableCell>
                                <TableCell className="font-mono text-xs">{e.path}</TableCell>
                                <TableCell className="text-right font-medium">{e.count}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>

                    {/* Status Code Analytics */}
                    <Card className="border-border bg-card">
                      <CardHeader className="border-b border-border pb-4">
                        <CardTitle className="text-sm font-semibold">Status Code Distribution</CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        <Table>
                          <TableHeader className="bg-muted/10">
                            <TableRow className="hover:bg-transparent border-border">
                              <TableHead>Status Code</TableHead>
                              <TableHead className="text-right">Total Logs</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {adminStats?.statusCodes.map((s, index) => (
                              <TableRow key={index} className="border-border">
                                <TableCell>
                                  <Badge className={s.statusCode < 300 ? "bg-green-500/10 text-green-500 text-[10px]" : "bg-red-500/10 text-red-500 text-[10px]"}>
                                    {s.statusCode}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right font-medium">{s.count}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                {/* USER MANAGEMENT */}
                <TabsContent value="users" className="space-y-6 m-0">
                  <Card className="border-border bg-card">
                    <CardHeader className="border-b border-border pb-4">
                      <CardTitle className="text-base">System User Accounts</CardTitle>
                      <CardDescription>Manage user role clears and block/suspend accounts</CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                      <Table>
                        <TableHeader className="bg-muted/30">
                          <TableRow className="hover:bg-transparent border-border">
                            <TableHead>Username</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead className="w-[150px]">Role</TableHead>
                            <TableHead className="w-[80px]">Keys</TableHead>
                            <TableHead className="w-[120px]">Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {usersList.map(u => (
                            <TableRow key={u.id} className="border-border">
                              <TableCell className="font-semibold">{u.username}</TableCell>
                              <TableCell className="text-xs text-muted-foreground">{u.email}</TableCell>
                              <TableCell>
                                {profile?.role === "Super Admin" ? (
                                  <Select 
                                    value={u.role.name} 
                                    onValueChange={(val) => { if (val) handleChangeUserRole(u.id, val) }}
                                  >
                                    <SelectTrigger className="h-8 bg-background border-border text-xs">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="bg-card border-border">
                                      <SelectItem value="User">User</SelectItem>
                                      <SelectItem value="Admin">Admin</SelectItem>
                                      <SelectItem value="Super Admin">Super Admin</SelectItem>
                                    </SelectContent>
                                  </Select>
                                ) : (
                                  <Badge variant="outline" className="text-primary border-primary/20">{u.role.name}</Badge>
                                )}
                              </TableCell>
                              <TableCell>{u._count.apiKeys}</TableCell>
                              <TableCell>
                                <Badge className={u.isSuspended ? "bg-red-500/10 text-red-500 border border-red-500/20 text-[10px]" : "bg-green-500/10 text-green-500 border border-green-500/20 text-[10px]"}>
                                  {u.isSuspended ? "Suspended" : "Active"}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right space-x-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleToggleUserSuspend(u.id, !u.isSuspended)}
                                  className="h-7 border-border text-[11px]"
                                >
                                  {u.isSuspended ? "Unsuspend" : "Suspend"}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleDeleteUser(u.id)}
                                  className="h-7 text-destructive hover:bg-destructive/10"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* CATEGORIES CRUD */}
                <TabsContent value="categories" className="space-y-6 m-0">
                  <Card className="border-border bg-card">
                    <CardHeader className="border-b border-border pb-4 flex flex-row items-center justify-between space-y-0">
                      <div>
                        <CardTitle className="text-base">API Categories</CardTitle>
                        <CardDescription>Manage routing groupings</CardDescription>
                      </div>
                      <Dialog open={catDialogOpen} onOpenChange={setCatDialogOpen}>
                        <DialogTrigger render={
                          <Button size="sm" onClick={() => {
                            setCategoryName("")
                            setEditCategoryId("")
                          }} />
                        }>
                          <Plus className="h-4 w-4 mr-1" />
                          <span>Add Category</span>
                        </DialogTrigger>
                        <DialogContent className="bg-card border-border">
                          <form onSubmit={handleSaveCategory}>
                            <DialogHeader>
                              <DialogTitle>{editCategoryId ? "Edit Category" : "Add New Category"}</DialogTitle>
                              <DialogDescription>Input category details to group endpoints</DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                              <div className="space-y-2">
                                <Label htmlFor="catName">Category Name</Label>
                                <Input
                                  id="catName"
                                  required
                                  value={categoryName}
                                  onChange={(e) => setCategoryName(e.target.value)}
                                  className="bg-background border-border"
                                />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button type="submit">Save Category</Button>
                            </DialogFooter>
                          </form>
                        </DialogContent>
                      </Dialog>
                    </CardHeader>
                    <CardContent className="p-0">
                      <Table>
                        <TableHeader className="bg-muted/30">
                          <TableRow className="hover:bg-transparent border-border">
                            <TableHead>Category Name</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {categories.map(c => (
                            <TableRow key={c.id} className="border-border">
                              <TableCell className="font-semibold">{c.name}</TableCell>
                              <TableCell className="text-right space-x-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setEditCategoryId(c.id)
                                    setCategoryName(c.name)
                                    setCatDialogOpen(true)
                                  }}
                                  className="h-7 border-border"
                                >
                                  Edit
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleDeleteCategory(c.id)}
                                  className="h-7 text-destructive hover:bg-destructive/10"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ENDPOINTS CRUD */}
                <TabsContent value="endpoints" className="space-y-6 m-0">
                  <Card className="border-border bg-card">
                    <CardHeader className="border-b border-border pb-4 flex flex-row items-center justify-between space-y-0">
                      <div>
                        <CardTitle className="text-base">API Endpoints</CardTitle>
                        <CardDescription>Manage active developer APIs and routes</CardDescription>
                      </div>
                      <Dialog open={endDialogOpen} onOpenChange={setEndDialogOpen}>
                        <DialogTrigger render={
                          <Button size="sm" onClick={() => {
                            setEndpointName("")
                            setEndpointPath("")
                            setEndpointMethod("GET")
                            setEndpointCategoryId(categories.length > 0 ? categories[0].id : "")
                            setEditEndpointId("")
                          }} />
                        }>
                          <Plus className="h-4 w-4 mr-1" />
                          <span>Add Endpoint</span>
                        </DialogTrigger>
                        <DialogContent className="bg-card border-border">
                          <form onSubmit={handleSaveEndpoint}>
                            <DialogHeader>
                              <DialogTitle>{editEndpointId ? "Edit Endpoint" : "Add New Endpoint"}</DialogTitle>
                              <DialogDescription>Configure route path variables and parameters</DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                              <div className="space-y-2">
                                <Label htmlFor="endName">Endpoint Name</Label>
                                <Input
                                  id="endName"
                                  required
                                  value={endpointName}
                                  onChange={(e) => setEndpointName(e.target.value)}
                                  className="bg-background border-border"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label>Method</Label>
                                  <Select value={endpointMethod} onValueChange={(val) => { if (val) setEndpointMethod(val) }}>
                                    <SelectTrigger className="bg-background border-border">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="bg-card border-border">
                                      <SelectItem value="GET">GET</SelectItem>
                                      <SelectItem value="POST">POST</SelectItem>
                                      <SelectItem value="PUT">PUT</SelectItem>
                                      <SelectItem value="DELETE">DELETE</SelectItem>
                                      <SelectItem value="PATCH">PATCH</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-2">
                                  <Label>Category</Label>
                                  <Select value={endpointCategoryId} onValueChange={(val) => { if (val) setEndpointCategoryId(val) }}>
                                    <SelectTrigger className="bg-background border-border">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="bg-card border-border">
                                      {categories.map(c => (
                                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="endPath">Endpoint Path (must start with /)</Label>
                                <Input
                                  id="endPath"
                                  placeholder="/api/v1/resource"
                                  required
                                  value={endpointPath}
                                  onChange={(e) => setEndpointPath(e.target.value)}
                                  className="bg-background border-border"
                                />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button type="submit">Save Endpoint</Button>
                            </DialogFooter>
                          </form>
                        </DialogContent>
                      </Dialog>
                    </CardHeader>
                    <CardContent className="p-0">
                      <Table>
                        <TableHeader className="bg-muted/30">
                          <TableRow className="hover:bg-transparent border-border">
                            <TableHead>Name</TableHead>
                            <TableHead>Method</TableHead>
                            <TableHead>Path</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {endpoints.map(e => (
                            <TableRow key={e.id} className="border-border">
                              <TableCell className="font-semibold">{e.name}</TableCell>
                              <TableCell>
                                <Badge className={e.method === "GET" ? "bg-green-500/10 text-green-500 text-[10px]" : "bg-primary/10 text-primary text-[10px]"}>
                                  {e.method}
                                </Badge>
                              </TableCell>
                              <TableCell className="font-mono text-xs">{e.path}</TableCell>
                              <TableCell className="text-xs text-muted-foreground">{e.category?.name || "Unassigned"}</TableCell>
                              <TableCell>
                                <Badge className={e.isActive ? "bg-green-500/10 text-green-500 border border-green-500/20 text-[10px]" : "bg-red-500/10 text-red-500 border border-red-500/20 text-[10px]"}>
                                  {e.isActive ? "Enabled" : "Disabled"}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right space-x-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleToggleEndpoint(e.id, !e.isActive)}
                                  className="h-7 border-border text-[11px]"
                                >
                                  {e.isActive ? "Disable" : "Enable"}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setEditEndpointId(e.id)
                                    setEndpointName(e.name)
                                    setEndpointPath(e.path)
                                    setEndpointMethod(e.method)
                                    setEndpointCategoryId(e.categoryId)
                                    setEndDialogOpen(true)
                                  }}
                                  className="h-7 border-border text-[11px]"
                                >
                                  Edit
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleDeleteEndpoint(e.id)}
                                  className="h-7 text-destructive hover:bg-destructive/10 text-[11px]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* TRAFFIC REQUEST LOGS */}
                <TabsContent value="logs" className="space-y-6 m-0">
                  <Card className="border-border bg-card">
                    <CardHeader className="border-b border-border pb-4">
                      <CardTitle className="text-base">API Traffic Request Logs</CardTitle>
                      <CardDescription>Live telemetry tracking request metrics</CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                      <Table>
                        <TableHeader className="bg-muted/30">
                          <TableRow className="hover:bg-transparent border-border">
                            <TableHead>Time</TableHead>
                            <TableHead>IP</TableHead>
                            <TableHead>Method</TableHead>
                            <TableHead>Path</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Duration</TableHead>
                            <TableHead>User</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {logs.map(l => (
                            <TableRow key={l.id} className="border-border">
                              <TableCell className="text-xs text-muted-foreground">{new Date(l.createdAt).toLocaleTimeString()}</TableCell>
                              <TableCell className="font-mono text-xs">{l.ip}</TableCell>
                              <TableCell>
                                <Badge className={l.method === "GET" ? "bg-green-500/10 text-green-500 text-[10px]" : "bg-primary/10 text-primary text-[10px]"}>{l.method}</Badge>
                              </TableCell>
                              <TableCell className="font-mono text-xs">{l.path}</TableCell>
                              <TableCell>
                                <Badge className={l.statusCode < 300 ? "bg-green-500/10 text-green-500 text-[10px]" : "bg-red-500/10 text-red-500 text-[10px]"}>
                                  {l.statusCode}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-xs">{l.duration}ms</TableCell>
                              <TableCell className="text-xs text-muted-foreground">{l.user ? l.user.username : "Guest"}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </TabsContent>

              </div>
            </Tabs>
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
