"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRight, Server, Folder, ChevronRight, Search, Play, BookOpen } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { api } from "@/lib/api"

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
  endpoints: Endpoint[]
}

export default function ApisPage() {
  const [categories, setCategories] = React.useState<Category[]>([])
  const [endpoints, setEndpoints] = React.useState<Endpoint[]>([])
  const [search, setSearch] = React.useState("")
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    const fetchData = async () => {
      try {
        const [catRes, endRes] = await Promise.all([
          api.request("/api/categories"),
          api.request("/api/endpoints")
        ])

        if (catRes.success) setCategories(catRes.data)
        
        let all = [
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
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const filteredEndpoints = endpoints.filter(e => 
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    e.path.toLowerCase().includes(search.toLowerCase())
  )

  // Group filtered endpoints by category
  const groupedApis: { [key: string]: { name: string, items: Endpoint[] } } = {}
  
  filteredEndpoints.forEach(e => {
    const catName = e.category ? e.category.name : "Unassigned"
    if (!groupedApis[catName]) {
      groupedApis[catName] = { name: catName, items: [] }
    }
    groupedApis[catName].items.push(e)
  })

  const getMethodBadge = (method: string) => {
    switch (method.toUpperCase()) {
      case "GET": return <Badge className="bg-green-500/10 text-green-500 border border-green-500/20">{method}</Badge>
      case "POST": return <Badge className="bg-primary/10 text-primary border border-primary/20">{method}</Badge>
      case "PUT": return <Badge className="bg-yellow-500/10 text-yellow-500 border border-yellow-500/20">{method}</Badge>
      case "DELETE": return <Badge className="bg-red-500/10 text-red-500 border border-red-500/20">{method}</Badge>
      default: return <Badge className="bg-muted-foreground/10 text-muted-foreground">{method}</Badge>
    }
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl flex-1 flex flex-col">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">API Catalog</h1>
          <p className="text-muted-foreground mt-1">Explore all the active APIs available on the Lcode Apis platform</p>
        </div>
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search API path or name..."
            className="pl-8 bg-background border-border"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center min-h-[300px]">
          <span className="text-muted-foreground">Loading catalogue...</span>
        </div>
      ) : Object.keys(groupedApis).length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border border-dashed border-border rounded-lg min-h-[300px]">
          <Server className="h-10 w-10 text-muted-foreground mb-3" />
          <h3 className="font-semibold text-lg">No APIs Found</h3>
          <p className="text-muted-foreground text-sm max-w-xs mt-1">Try refining your search or add endpoints via the admin console.</p>
        </div>
      ) : (
        <div className="space-y-10">
          {Object.keys(groupedApis).map((catName) => (
            <div key={catName} className="space-y-4">
              <div className="flex items-center space-x-2 border-b border-border pb-2">
                <Folder className="h-5 w-5 text-primary stroke-[1.5]" />
                <h2 className="text-xl font-semibold tracking-tight">{catName}</h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {groupedApis[catName].items.map((api) => (
                  <Card key={api.id} className="border-border bg-card transition-all hover:shadow-md hover:border-primary/30">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <div className="space-y-1">
                        <CardTitle className="text-base font-semibold">{api.name}</CardTitle>
                        <code className="text-xs text-muted-foreground font-mono block bg-muted/30 px-1.5 py-0.5 rounded w-fit">
                          {api.path}
                        </code>
                      </div>
                      <div>
                        {getMethodBadge(api.method)}
                      </div>
                    </CardHeader>
                    <CardContent className="pt-4 flex justify-end space-x-2">
                      <Link
                        href={`/docs?path=${encodeURIComponent(api.path)}`}
                        className={buttonVariants({ variant: "ghost", size: "sm", className: "hover:text-primary" })}
                      >
                        <BookOpen className="h-4 w-4 mr-1.5" />
                        <span>Docs</span>
                      </Link>
                      <Link
                        href={`/playground?path=${encodeURIComponent(api.path)}`}
                        className={buttonVariants({ variant: "outline", size: "sm", className: "border-border hover:bg-primary/5 hover:text-primary" })}
                      >
                        <Play className="h-4 w-4 mr-1.5" />
                        <span>Test</span>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
