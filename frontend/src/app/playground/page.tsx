"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import { Play, Clipboard, Check, Terminal, ShieldAlert, Cpu } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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

function PlaygroundContent() {
  const searchParams = useSearchParams()
  const pathParam = searchParams.get("path")

  const [endpoints, setEndpoints] = React.useState<Endpoint[]>([])
  const [selectedEndpoint, setSelectedEndpoint] = React.useState<Endpoint | null>(null)
  
  // Api Keys & inputs
  const [userKeys, setUserKeys] = React.useState<{ id: string; key: string }[]>([])
  const [selectedApiKey, setSelectedApiKey] = React.useState("")
  const [manualApiKey, setManualApiKey] = React.useState("")
  const [inputs, setInputs] = React.useState<{ [key: string]: string }>({})

  // Tester output states
  const [snippetTab, setSnippetTab] = React.useState("curl")
  const [copied, setCopied] = React.useState(false)
  const [resStatus, setResStatus] = React.useState<number | string>("-")
  const [resLatency, setResLatency] = React.useState("-")
  const [resBody, setResBody] = React.useState("")
  const [sendLoading, setSendLoading] = React.useState(false)

  React.useEffect(() => {
    const loadEndpoints = async () => {
      try {
        const endRes = await apiHelper.request("/api/endpoints")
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

        // Pre-select based on URL query parameter if present
        const selectedPath = pathParam || "/api/test/hello"
        const matched = all.find(e => e.path === selectedPath)
        if (matched) {
          setSelectedEndpoint(matched)
        }
      } catch (err) {
        console.error(err)
      }
    }
    loadEndpoints()

    // Fetch user keys
    const storedToken = window.localStorage.getItem("token")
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

  const handleEndpointChange = (path: string) => {
    const match = endpoints.find(e => e.path === path)
    if (match) {
      setSelectedEndpoint(match)
      setInputs({})
      setResBody("")
      setResStatus("-")
      setResLatency("-")
    }
  }

  const handleInputChange = (name: string, value: string) => {
    setInputs(prev => ({ ...prev, [name]: value }))
  }

  const spec = selectedEndpoint ? (docsSpecs[selectedEndpoint.path] || {
    name: selectedEndpoint.name,
    description: "System API route tester interface.",
    params: [
      { name: "x-api-key", type: "string", location: "header", description: "Authorization API Key (if required)" }
    ]
  }) : null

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
      default: return <Badge className="bg-muted-foreground/10 text-muted-foreground">{method}</Badge>
    }
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl flex-1 flex flex-col">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">API Playground</h1>
        <p className="text-muted-foreground mt-1">Configure parameters, select API keys, and test endpoints live</p>
      </div>

      <div className="grid md:grid-cols-12 gap-8 flex-1">
        {/* INPUTS / CONFIG CARD */}
        <div className="md:col-span-5 space-y-6">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-lg flex items-center space-x-2">
                <Terminal className="h-5 w-5 text-primary" />
                <span>Configure Request</span>
              </CardTitle>
              <CardDescription>Select endpoint and fill variables</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Endpoint selection */}
              <div className="space-y-2">
                <Label>Select Endpoint</Label>
                <Select value={selectedEndpoint?.path || ""} onValueChange={(val) => { if (val) handleEndpointChange(val) }}>
                  <SelectTrigger className="w-full bg-background border-border">
                    <SelectValue placeholder="Select API path..." />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    {endpoints.map(e => (
                      <SelectItem key={e.id} value={e.path}>
                        {e.method} {e.path}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedEndpoint && spec && (
                <>
                  {/* API Key selector */}
                  {userKeys.length > 0 ? (
                    <div className="space-y-2">
                      <Label>Developer Key</Label>
                      <Select value={selectedApiKey} onValueChange={(val) => {
                        if (val) {
                          setSelectedApiKey(val)
                          setManualApiKey(val)
                        }
                      }}>
                        <SelectTrigger className="w-full bg-background border-border">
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
                    <div className="space-y-2">
                      <Label htmlFor="pg-key-input">API Key (x-api-key)</Label>
                      <Input
                        id="pg-key-input"
                        placeholder="lc_..."
                        className="bg-background border-border"
                        value={manualApiKey}
                        onChange={(e) => setManualApiKey(e.target.value)}
                      />
                    </div>
                  )}

                  {/* Dynamic inputs for endpoint params */}
                  {spec.params.filter(p => p.name !== "x-api-key").map(p => (
                    <div key={p.name} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <Label htmlFor={`input-${p.name}`}>{p.name}</Label>
                        <Badge variant="outline" className="text-[9px] uppercase tracking-tight py-0 text-primary border-primary/20">{p.location}</Badge>
                      </div>
                      <Input
                        id={`input-${p.name}`}
                        placeholder={`Enter ${p.name}`}
                        className="bg-background border-border"
                        value={inputs[p.name] || ""}
                        onChange={(e) => handleInputChange(p.name, e.target.value)}
                      />
                    </div>
                  ))}
                </>
              )}
            </CardContent>
            <CardFooter>
              <Button className="w-full" size="lg" onClick={handleSendRequest} disabled={sendLoading || !selectedEndpoint}>
                {sendLoading ? "Executing request..." : <><Play className="h-4 w-4 mr-2" /><span>Send API Query</span></>}
              </Button>
            </CardFooter>
          </Card>

          {/* CODE SNIPPETS CARD */}
          {selectedEndpoint && spec && (
            <Card className="border-border bg-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Generate Client Code</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Tabs value={snippetTab} onValueChange={setSnippetTab} className="w-full">
                  <TabsList className="grid grid-cols-3 bg-muted border border-border">
                    <TabsTrigger value="curl" className="text-xs data-[state=active]:bg-background">cURL</TabsTrigger>
                    <TabsTrigger value="js" className="text-xs data-[state=active]:bg-background">JS Fetch</TabsTrigger>
                    <TabsTrigger value="python" className="text-xs data-[state=active]:bg-background">Python</TabsTrigger>
                  </TabsList>
                </Tabs>
                <div className="relative">
                  <pre className="code-box select-all max-h-[160px] text-xs pr-12 overflow-y-auto">{generateSnippet()}</pre>
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={handleCopyCode}
                    className="absolute right-2 top-2 h-7 w-7 border-border hover:bg-muted text-muted-foreground"
                  >
                    {copied ? <Check className="h-3 w-3 text-green-500" /> : <Clipboard className="h-3 w-3" />}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* RESPONSE PREVIEW */}
        <div className="md:col-span-7 flex flex-col h-full">
          <Card className="border-border bg-card flex-1 flex flex-col min-h-[400px]">
            <CardHeader className="border-b border-border pb-4 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center space-x-2">
                  <Cpu className="h-5 w-5 text-primary" />
                  <span>Execution Output</span>
                </CardTitle>
                <CardDescription>Response body and telemetry details</CardDescription>
              </div>
              <div className="flex items-center space-x-3 text-xs">
                <div>Status: <span className={`font-semibold ${typeof resStatus === "number" && resStatus < 300 ? "text-green-500 font-bold" : "text-red-500 font-bold"}`}>{resStatus}</span></div>
                <div className="border-l border-border pl-3">Latency: <span className="font-semibold text-foreground">{resLatency}</span></div>
              </div>
            </CardHeader>
            <CardContent className="flex-1 p-0 flex flex-col min-h-0 bg-slate-950 text-slate-100 rounded-b-lg">
              <pre className="flex-1 p-6 font-mono text-[11px] leading-relaxed overflow-auto select-all max-h-[500px]">
                {resBody || '{\n  "message": "API Playground ready. Configure the variables and click Send API Query to fetch results."\n}'}
              </pre>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default function PlaygroundPage() {
  return (
    <React.Suspense fallback={<div className="flex-1 flex items-center justify-center"><span className="text-muted-foreground">Loading playground UI...</span></div>}>
      <PlaygroundContent />
    </React.Suspense>
  )
}
