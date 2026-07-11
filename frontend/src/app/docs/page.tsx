"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import { Search, Star, Play, Clipboard, Check, Activity, BookOpen, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { api as apiHelper } from "@/lib/api"

interface Endpoint {
  id: string
  name: string
  path: string
  method: string
  isActive: boolean
  categoryId: string
  category: { name: string }
}

interface Category {
  id: string
  name: string
}

interface RequestLog {
  id: string
  ip: string
  method: string
  path: string
  statusCode: number
  duration: number
  createdAt: string
}

// Specs configuration (equivalent to specs.js)
const docsSpecs: { [key: string]: { name: string; description: string; params: { name: string; type: string; location: string; description: string }[] } } = {
  "/api/test/hello": {
    name: "Hello Tester API",
    description: "A demonstration endpoint to verify API key validation. Simply returns a welcome message back with query details.",
    params: [
      { name: "x-api-key", type: "string", location: "header", description: "Your generated API Key (required)" },
      { name: "name", type: "string", location: "query", description: "Name to greet in response (optional)" }
    ]
  },
  "/api/auth/register": {
    name: "User Registration",
    description: "Registers a new user account with Lcode Apis. Returns access token, refresh token, and account metadata.",
    params: [
      { name: "username", type: "string", location: "body", description: "Username (3-30 chars, required)" },
      { name: "email", type: "string", location: "body", description: "Valid email address (required)" },
      { name: "password", type: "string", location: "body", description: "Security password (min 6 chars, required)" }
    ]
  },
  "/api/auth/login": {
    name: "User Login",
    description: "Authenticates an existing user and returns access/refresh JWT tokens.",
    params: [
      { name: "email", type: "string", location: "body", description: "User email address (required)" },
      { name: "password", type: "string", location: "body", description: "User password (required)" }
    ]
  }
}

function DocsContent() {
  const searchParams = useSearchParams()
  const pathParam = searchParams.get("path")

  const [endpoints, setEndpoints] = React.useState<Endpoint[]>([])
  const [categories, setCategories] = React.useState<Category[]>([])
  const [selectedEndpoint, setSelectedEndpoint] = React.useState<Endpoint | null>(null)
  
  // Filters
  const [search, setSearch] = React.useState("")
  const [selectedCategory, setSelectedCategory] = React.useState("all")
  const [showStarredOnly, setShowStarredOnly] = React.useState(false)
  const [favorites, setFavorites] = React.useState<string[]>([])

  // State for user's keys & history
  const [history, setHistory] = React.useState<RequestLog[]>([])
  const [historyLoading, setHistoryLoading] = React.useState(false)
  const [userKeys, setUserKeys] = React.useState<{ id: string; key: string }[]>([])
  const [selectedApiKey, setSelectedApiKey] = React.useState("")
  const [manualApiKey, setManualApiKey] = React.useState("")
  const [tokenExists, setTokenExists] = React.useState(false)

  // Dynamic inputs for Playground
  const [inputs, setInputs] = React.useState<{ [key: string]: string }>({})

  // Playground Output
  const [snippetTab, setSnippetTab] = React.useState("curl")
  const [copied, setCopied] = React.useState(false)
  const [resStatus, setResStatus] = React.useState<number | string>("-")
  const [resLatency, setResLatency] = React.useState("-")
  const [resBody, setResBody] = React.useState("")
  const [sendLoading, setSendLoading] = React.useState(false)

  // Load Initial Data
  React.useEffect(() => {
    // Load favorites from local storage
    const storedFavs = JSON.parse(window.localStorage.getItem("fav_endpoints") || "[]")
    setFavorites(storedFavs)

    const storedToken = window.localStorage.getItem("token")
    setTokenExists(!!storedToken)

    const loadData = async () => {
      try {
        const [catRes, endRes] = await Promise.all([
          apiHelper.request("/api/categories"),
          apiHelper.request("/api/endpoints")
        ])

        if (catRes.success) setCategories(catRes.data)
        
        let all: Endpoint[] = [
          {
            id: "test-hello",
            name: "Hello Tester API",
            path: "/api/test/hello",
            method: "GET",
            isActive: true,
            category: { name: "Testing & Demos" },
            categoryId: "testing-demos"
          }
        ]
        
        if (endRes.success) {
          all = [...all, ...endRes.data]
        }
        setEndpoints(all)

        // Handle URL Path param selection
        if (pathParam) {
          const matched = all.find(e => e.path === pathParam)
          if (matched) {
            setSelectedEndpoint(matched)
          }
        }
      } catch (err) {
        console.error(err)
      }
    }
    loadData()

    // Fetch user keys if logged in
    if (storedToken) {
      apiHelper.request("/api/keys")
        .then(res => {
          if (res.success && res.data.length > 0) {
            const active = res.data.filter((k: any) => k.isActive)
            setUserKeys(active)
            if (active.length > 0) {
              setSelectedApiKey(active[0].key)
              setManualApiKey(active[0].key)
            }
          }
        })
        .catch(() => {})
    }
  }, [pathParam])

  // Select endpoint triggers history load & inputs reset
  const handleSelectEndpoint = (endpoint: Endpoint) => {
    setSelectedEndpoint(endpoint)
    setInputs({})
    setResBody("")
    setResStatus("-")
    setResLatency("-")
    
    // Load history
    if (tokenExists) {
      setHistoryLoading(true)
      apiHelper.request(`/api/user/history?path=${encodeURIComponent(endpoint.path)}`)
        .then(res => {
          if (res.success) setHistory(res.data)
        })
        .catch(() => {})
        .finally(() => setHistoryLoading(false))
    }
  }

  const toggleFavorite = (path: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const updated = [...favorites]
    const idx = updated.indexOf(path)
    if (idx > -1) {
      updated.splice(idx, 1)
    } else {
      updated.push(path)
    }
    setFavorites(updated)
    window.localStorage.setItem("fav_endpoints", JSON.stringify(updated))
  }

  const handleInputChange = (name: string, value: string) => {
    setInputs(prev => ({ ...prev, [name]: value }))
  }

  // Filter endpoints list
  const filteredEndpoints = endpoints.filter(e => {
    const matchesSearch = e.name.toLowerCase().includes(search.toLowerCase()) || e.path.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = selectedCategory === "all" || e.categoryId === selectedCategory
    const matchesStarred = !showStarredOnly || favorites.includes(e.path)
    return matchesSearch && matchesCategory && matchesStarred
  })

  // Specs & metadata for current endpoint
  const spec = selectedEndpoint ? (docsSpecs[selectedEndpoint.path] || {
    name: selectedEndpoint.name,
    description: "System endpoint for Lcode Apis service execution.",
    params: [
      { name: "x-api-key", type: "string", location: "header", description: "Authorization API Key (if required)" }
    ]
  }) : null

  // Code Snippet generator details
  const getFullUrl = () => {
    if (!selectedEndpoint) return ""
    const origin = process.env.NEXT_PUBLIC_API_URL || (typeof window !== "undefined" ? window.location.origin : "http://localhost:4000")
    const params = new URLSearchParams()
    
    if (spec) {
      spec.params.forEach(p => {
        if (p.location === "query" && inputs[p.name]) {
          params.append(p.name, inputs[p.name])
        }
      })
    }
    const qStr = params.toString() ? `?${params.toString()}` : ""
    return `${origin}${selectedEndpoint.path}${qStr}`
  }

  const generateSnippet = () => {
    if (!selectedEndpoint || !spec) return ""
    const url = getFullUrl()
    const key = manualApiKey || ""

    const headers: { [key: string]: string } = {}
    if (key) headers["x-api-key"] = key

    const bodyParams: { [key: string]: string } = {}
    spec.params.forEach(p => {
      if (p.location === "body" && inputs[p.name]) {
        bodyParams[p.name] = inputs[p.name]
      }
    })

    if (snippetTab === "curl") {
      let snippet = `curl -X ${selectedEndpoint.method} "${url}"`
      Object.keys(headers).forEach(h => {
        snippet += ` \\\n  -H "${h}: ${headers[h]}"`
      })
      if (Object.keys(bodyParams).length > 0) {
        snippet += ` \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(bodyParams)}'`
      }
      return snippet
    }

    if (snippetTab === "js") {
      let snippet = `fetch("${url}", {\n  method: "${selectedEndpoint.method}",\n  headers: {\n`
      snippet += `    "Content-Type": "application/json",\n`
      Object.keys(headers).forEach(h => {
        snippet += `    "${h}": "${headers[h]}",\n`
      });
      snippet += `  }`
      if (Object.keys(bodyParams).length > 0) {
        snippet += `,\n  body: JSON.stringify(${JSON.stringify(bodyParams, null, 4).replace(/\n/g, "\n  ")})`
      }
      snippet += `\n})\n.then(res => res.json())\n.then(console.log);`
      return snippet
    }

    if (snippetTab === "python") {
      let snippet = `import requests\n\nurl = "${url}"\n`
      if (Object.keys(headers).length > 0) {
        snippet += `headers = {\n`
        Object.keys(headers).forEach(h => {
          snippet += `    "${h}": "${headers[h]}",\n`
        })
        snippet += `}\n`
      } else {
        snippet += `headers = {}\n`
      }
      if (Object.keys(bodyParams).length > 0) {
        snippet += `payload = ${JSON.stringify(bodyParams, null, 4)}\n`
        snippet += `response = requests.${selectedEndpoint.method.toLowerCase()}(url, json=payload, headers=headers)\n`
      } else {
        snippet += `response = requests.${selectedEndpoint.method.toLowerCase()}(url, headers=headers)\n`
      }
      snippet += `print(response.json())`
      return snippet
    }

    return ""
  }

  const handleCopyCode = () => {
    navigator.clipboard.writeText(generateSnippet())
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSendRequest = async () => {
    if (!selectedEndpoint || !spec) return
    setSendLoading(true)
    setResBody("")
    setResStatus("-")
    setResLatency("-")

    const key = manualApiKey || ""
    const headers: { [key: string]: string } = { "Content-Type": "application/json" }
    if (key) headers["x-api-key"] = key

    const queryParams = new URLSearchParams()
    const bodyParams: { [key: string]: string } = {}

    spec.params.forEach(p => {
      if (inputs[p.name]) {
        if (p.location === "query") queryParams.append(p.name, inputs[p.name])
        else if (p.location === "body") bodyParams[p.name] = inputs[p.name]
      }
    })

    const qStr = queryParams.toString() ? `?${queryParams.toString()}` : ""
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "";
    const url = `${baseUrl}${selectedEndpoint.path}${qStr}`

    const start = Date.now()
    try {
      const res = await fetch(url, {
        method: selectedEndpoint.method,
        headers,
        ...(selectedEndpoint.method !== "GET" && { body: JSON.stringify(bodyParams) })
      })
      const duration = Date.now() - start
      const data = await res.json()

      setResStatus(res.status)
      setResLatency(`${duration}ms`)
      setResBody(JSON.stringify(data, null, 2))

      // Refresh log list history
      if (tokenExists) {
        apiHelper.request(`/api/user/history?path=${encodeURIComponent(selectedEndpoint.path)}`)
          .then(r => { if (r.success) setHistory(r.data) })
          .catch(() => {})
      }
    } catch (err: any) {
      setResStatus("Error")
      setResLatency("-")
      setResBody(JSON.stringify({ error: err.message }, null, 2))
    } finally {
      setSendLoading(false)
    }
  }

  const getMethodBadge = (method: string) => {
    switch (method.toUpperCase()) {
      case "GET": return <Badge className="bg-green-500/10 text-green-500 hover:bg-green-500/20 border border-green-500/20 text-[10px] font-bold">{method}</Badge>
      case "POST": return <Badge className="bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 text-[10px] font-bold">{method}</Badge>
      case "PUT": return <Badge className="bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20 border border-yellow-500/20 text-[10px] font-bold">{method}</Badge>
      case "DELETE": return <Badge className="bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/20 text-[10px] font-bold">{method}</Badge>
      default: return <Badge className="bg-muted-foreground/10 text-muted-foreground">{method}</Badge>
    }
  }

  return (
    <div className="docs-container border-t border-border">
      {/* COLUMN 1: SIDEBAR */}
      <aside className="sidebar">
        <div className="space-y-1">
          <Input
            placeholder="Search API..."
            className="search-box bg-background border-border"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <span className="filter-label">Categories</span>
          <button
            className={`category-pill ${selectedCategory === "all" ? "active" : ""}`}
            onClick={() => setSelectedCategory("all")}
          >
            All Categories
          </button>
          {categories.map(c => (
            <button
              key={c.id}
              className={`category-pill ${selectedCategory === c.id ? "active" : ""}`}
              onClick={() => setSelectedCategory(c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>

        <div className="filter-group border-t border-border pt-4">
          <span className="filter-label">Filters</span>
          <div className="flex items-center justify-between px-2 text-sm text-muted-foreground">
            <span>Starred Only</span>
            <Switch
              checked={showStarredOnly}
              onCheckedChange={setShowStarredOnly}
              className="data-[state=checked]:bg-primary"
            />
          </div>
        </div>

        <div className="filter-group border-t border-border pt-4 flex-1 flex flex-col min-h-0">
          <span className="filter-label">Endpoints Catalog</span>
          <div className="space-y-1 overflow-y-auto pr-1 flex-1">
            {filteredEndpoints.map(e => (
              <div
                key={e.id}
                onClick={() => handleSelectEndpoint(e)}
                className={`endpoint-item ${selectedEndpoint?.id === e.id ? "active border-l-2 border-primary" : ""}`}
              >
                <div className="endpoint-item-left">
                  {getMethodBadge(e.method)}
                  <span className="endpoint-path font-mono text-[11px] font-medium tracking-tight text-foreground/80">
                    {e.path}
                  </span>
                </div>
                <button
                  onClick={(event) => toggleFavorite(e.path, event)}
                  className={`fav-star ${favorites.includes(e.path) ? "active" : ""}`}
                >
                  ★
                </button>
              </div>
            ))}
            {filteredEndpoints.length === 0 && (
              <span className="text-xs text-muted-foreground px-2 py-4 block">No APIs match filter criteria.</span>
            )}
          </div>
        </div>
      </aside>

      {/* COLUMN 2: SPECS MIDDLE */}
      <main className="content-column border-r border-border bg-background/50">
        {selectedEndpoint && spec ? (
          <div className="space-y-8 animate-in fade-in duration-200">
            <div className="flex items-center space-x-2">
              {getMethodBadge(selectedEndpoint.method)}
              <code className="text-sm font-semibold font-mono bg-muted/50 px-2 py-1 rounded text-primary">
                {selectedEndpoint.path}
              </code>
            </div>

            <div>
              <h1 className="text-3xl font-bold tracking-tight mb-2">{spec.name}</h1>
              <p className="text-muted-foreground leading-relaxed text-sm">{spec.description}</p>
            </div>

            <div className="space-y-3">
              <h2 className="text-lg font-bold border-b border-border pb-1">Request Specifications</h2>
              <div className="border border-border rounded-lg overflow-hidden bg-background">
                <Table>
                  <TableHeader className="bg-muted/30">
                    <TableRow className="hover:bg-transparent border-border">
                      <TableHead className="w-[150px]">Parameter</TableHead>
                      <TableHead className="w-[80px]">Type</TableHead>
                      <TableHead className="w-[80px]">Location</TableHead>
                      <TableHead>Description</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {spec.params.map(p => (
                      <TableRow key={p.name} className="border-border">
                        <TableCell className="font-mono text-xs font-semibold">{p.name}</TableCell>
                        <TableCell><Badge variant="secondary" className="font-mono text-[10px]">{p.type}</Badge></TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px] text-primary border-primary/20">{p.location}</Badge></TableCell>
                        <TableCell className="text-muted-foreground text-xs">{p.description}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Logs History for authenticated path logs */}
            <div className="space-y-3">
              <h2 className="text-lg font-bold border-b border-border pb-1">Your Execution History</h2>
              {!tokenExists ? (
                <div className="flex items-center space-x-2 rounded-md bg-muted/40 p-4 border border-border">
                  <AlertCircle className="h-5 w-5 text-muted-foreground shrink-0" />
                  <span className="text-sm text-muted-foreground">Please login to view execution history.</span>
                </div>
              ) : historyLoading ? (
                <span className="text-xs text-muted-foreground">Loading recent logs...</span>
              ) : history.length === 0 ? (
                <span className="text-xs text-muted-foreground">No recent requests recorded for this path.</span>
              ) : (
                <div className="border border-border rounded-lg overflow-hidden bg-background">
                  <Table>
                    <TableHeader className="bg-muted/30">
                      <TableRow className="hover:bg-transparent border-border">
                        <TableHead className="w-[120px]">Timestamp</TableHead>
                        <TableHead className="w-[120px]">IP</TableHead>
                        <TableHead className="w-[80px]">Status</TableHead>
                        <TableHead className="w-[80px]">Latency</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {history.map(h => (
                        <TableRow key={h.id} className="border-border">
                          <TableCell className="text-xs text-muted-foreground">
                            {new Date(h.createdAt).toLocaleTimeString()}
                          </TableCell>
                          <TableCell className="font-mono text-xs">{h.ip}</TableCell>
                          <TableCell>
                            <Badge className={h.statusCode < 300 ? "bg-green-500/10 text-green-500 border border-green-500/20 text-[10px]" : "bg-red-500/10 text-red-500 border border-red-500/20 text-[10px]"}>
                              {h.statusCode}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs">{h.duration}ms</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center py-20 h-full">
            <BookOpen className="h-12 w-10 text-muted-foreground/60 mb-3 stroke-[1.5]" />
            <h2 className="text-xl font-bold tracking-tight">API Spec Explorer</h2>
            <p className="text-muted-foreground text-sm max-w-sm mt-1">Select an endpoint from the catalog to see documentation schema, query properties, and test execution history logs.</p>
          </div>
        )}
      </main>

      {/* COLUMN 3: PLAYGROUND & SNIPPETS */}
      <aside className="playground-column">
        {selectedEndpoint && spec ? (
          <div className="space-y-6 flex flex-col h-full animate-in fade-in duration-200">
            {/* Snippet box */}
            <div className="space-y-2">
              <h3 className="text-sm font-semibold tracking-tight text-muted-foreground uppercase">Code Snippet</h3>
              <Tabs value={snippetTab} onValueChange={setSnippetTab} className="w-full">
                <TabsList className="grid grid-cols-3 bg-muted border border-border rounded-md">
                  <TabsTrigger value="curl" className="text-xs data-[state=active]:bg-background">cURL</TabsTrigger>
                  <TabsTrigger value="js" className="text-xs data-[state=active]:bg-background">JS Fetch</TabsTrigger>
                  <TabsTrigger value="python" className="text-xs data-[state=active]:bg-background">Python</TabsTrigger>
                </TabsList>
              </Tabs>
              <div className="relative">
                <pre className="code-box select-all">{generateSnippet()}</pre>
                <Button
                  size="icon"
                  variant="outline"
                  onClick={handleCopyCode}
                  className="absolute right-2 top-2 h-7 w-7 border-border hover:bg-muted text-muted-foreground"
                >
                  {copied ? <Check className="h-3 w-3 text-green-500" /> : <Clipboard className="h-3 w-3" />}
                </Button>
              </div>
            </div>

            {/* Tester Box */}
            <div className="border-t border-border pt-4 space-y-4">
              <h3 className="text-sm font-semibold tracking-tight text-muted-foreground uppercase">API Tester Playground</h3>
              
              <div className="space-y-3">
                {userKeys.length > 0 ? (
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Select API Key</Label>
                    <Select value={selectedApiKey} onValueChange={(val) => {
                      if (val) {
                        setSelectedApiKey(val)
                        setManualApiKey(val)
                      }
                    }}>
                      <SelectTrigger className="w-full h-9 bg-background border-border">
                        <SelectValue placeholder="Choose Key" />
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border">
                        <SelectItem value="manual">-- Custom Manual Input --</SelectItem>
                        {userKeys.map(k => (
                          <SelectItem key={k.id} value={k.key}>{k.key.substring(0,12)}...</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : null}

                {(!userKeys.length || selectedApiKey === "manual") && (
                  <div className="space-y-1">
                    <Label htmlFor="pg-key" className="text-xs text-muted-foreground">API Key (x-api-key)</Label>
                    <Input
                      id="pg-key"
                      placeholder="lc_..."
                      className="h-9 bg-background border-border"
                      value={manualApiKey}
                      onChange={(e) => setManualApiKey(e.target.value)}
                    />
                  </div>
                )}

                {/* Render Dynamic parameters inputs (ignoring key which is in header block) */}
                {spec.params.filter(p => p.name !== "x-api-key").map(p => (
                  <div key={p.name} className="space-y-1">
                    <Label className="text-xs text-muted-foreground capitalize">
                      {p.name} <span className="text-[10px] font-normal font-mono text-primary">({p.location})</span>
                    </Label>
                    <Input
                      placeholder={`Enter value`}
                      className="h-9 bg-background border-border"
                      value={inputs[p.name] || ""}
                      onChange={(e) => handleInputChange(p.name, e.target.value)}
                    />
                  </div>
                ))}

                <Button className="w-full mt-2" onClick={handleSendRequest} disabled={sendLoading}>
                  {sendLoading ? "Executing request..." : <><Play className="h-3.5 w-3.5 mr-1.5" /><span>Execute Request</span></>}
                </Button>
              </div>
            </div>

            {/* Test output box */}
            <div className="border-t border-border pt-4 flex-1 flex flex-col min-h-0 space-y-2">
              <h3 className="text-sm font-semibold tracking-tight text-muted-foreground uppercase">Response Details</h3>
              <div className="flex justify-between items-center text-xs text-muted-foreground bg-muted/40 p-2 border border-border rounded">
                <div>Status: <span className={`font-semibold ${typeof resStatus === "number" && resStatus < 300 ? "text-green-500" : "text-red-500"}`}>{resStatus}</span></div>
                <div>Latency: <span className="font-semibold text-foreground">{resLatency}</span></div>
              </div>
              <pre className="code-box flex-1 min-h-[150px] overflow-y-auto text-xs bg-slate-950 text-slate-100 max-h-[250px]">
                {resBody || '{\n  "message": "Click Execute to make a query request."\n}'}
              </pre>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center py-20 h-full text-muted-foreground">
            <Play className="h-8 w-8 text-muted-foreground/40 mb-2" />
            <span className="text-xs">Select an API path to test</span>
          </div>
        )}
      </aside>
    </div>
  )
}

export default function DocsPage() {
  return (
    <React.Suspense fallback={<div className="flex-1 flex items-center justify-center"><span className="text-muted-foreground">Loading documentation UI...</span></div>}>
      <DocsContent />
    </React.Suspense>
  )
}
