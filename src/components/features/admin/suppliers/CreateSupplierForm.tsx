"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  useAdminSuppliers,
  useCreateSupplier,
} from "@/hooks/admin/useAdminSuppliers";
import { ArrowLeft, Eye, EyeOff, Loader2, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function CreateSupplierForm() {
  const router = useRouter();
  const createMutation = useCreateSupplier();
  const { data: suppliersData } = useAdminSuppliers();
  const suppliers = suppliersData?.data?.suppliers || [];

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [apiBase, setApiBase] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
  const [priorityInt, setPriorityInt] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [supplierKind, setSupplierKind] = useState<
    "standalone" | "parent" | "child"
  >("standalone");
  const [protocolKey, setProtocolKey] = useState<"adex_v1" | "msorg_v1">(
    "adex_v1"
  );
  const [parentSupplierId, setParentSupplierId] = useState("");
  const isProtocolParent = supplierKind === "parent";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !name ||
      !slug ||
      (!isProtocolParent && (!apiBase || !apiKey)) ||
      (supplierKind === "child" && !parentSupplierId)
    ) {
      return;
    }

    createMutation.mutate(
      {
        name,
        slug,
        ...(isProtocolParent
          ? { supplierKind: "parent" as const, protocolKey }
          : {
              apiBase,
              apiKey,
              parentSupplierId:
                supplierKind === "child" ? parentSupplierId : null,
            }),
        priorityInt,
        isActive,
      },
      {
        onSuccess: () => {
          router.push("/admin/dashboard/suppliers");
        },
      }
    );
  };

  // Auto-generate slug from name
  const handleNameChange = (value: string) => {
    setName(value);
    if (!slug || slug === name.toLowerCase().replace(/\s+/g, "-")) {
      setSlug(value.toLowerCase().replace(/\s+/g, "-"));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin/dashboard/suppliers">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Suppliers
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Supplier</CardTitle>
          <CardDescription>
            Add a new data supplier to the system.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm font-medium">
                Supplier relationship
                <select
                  aria-label="Supplier relationship"
                  value={supplierKind}
                  onChange={(e) =>
                    setSupplierKind(e.target.value as typeof supplierKind)
                  }
                  className="bg-background h-9 w-full rounded-md border px-2"
                >
                  <option value="standalone">Standalone supplier</option>
                  <option value="child">Child supplier using a protocol</option>
                  <option value="parent">Protocol parent (company)</option>
                </select>
              </label>
              {isProtocolParent ? (
                <label className="space-y-2 text-sm font-medium">
                  Protocol
                  <select
                    aria-label="Protocol"
                    value={protocolKey}
                    onChange={(e) =>
                      setProtocolKey(e.target.value as typeof protocolKey)
                    }
                    className="bg-background h-9 w-full rounded-md border px-2"
                  >
                    <option value="adex_v1">ADEX compatible</option>
                    <option value="msorg_v1">MSORG compatible</option>
                  </select>
                </label>
              ) : supplierKind === "child" ? (
                <label className="space-y-2 text-sm font-medium">
                  Protocol parent
                  <select
                    aria-label="Protocol parent"
                    value={parentSupplierId}
                    onChange={(e) => setParentSupplierId(e.target.value)}
                    className="bg-background h-9 w-full rounded-md border px-2"
                  >
                    <option value="">Choose parent</option>
                    {suppliers
                      .filter((s) => s.supplierKind === "parent")
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} · {s.protocolKey}
                        </option>
                      ))}
                  </select>
                </label>
              ) : null}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Supplier Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="My Supplier"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="slug">Slug</Label>
                <Input
                  id="slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="my-supplier"
                  className="font-mono"
                  required
                />
                <p className="text-muted-foreground text-xs">
                  Unique identifier (auto-generated from name)
                </p>
              </div>
            </div>

            {!isProtocolParent && (
              <div className="space-y-2">
                <Label htmlFor="apiBase">API Base URL</Label>
                <Input
                  id="apiBase"
                  value={apiBase}
                  onChange={(e) => setApiBase(e.target.value)}
                  placeholder="https://api.supplier.com/v1"
                  className="font-mono"
                  required
                />
              </div>
            )}

            {!isProtocolParent && (
              <div className="space-y-2">
                <Label htmlFor="apiKey">API Key</Label>
                <div className="relative">
                  <Input
                    id="apiKey"
                    type={showApiKey ? "text" : "password"}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="sk_live_..."
                    className="pr-10"
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute top-0 right-0 h-full px-3 hover:bg-transparent"
                    onClick={() => setShowApiKey(!showApiKey)}
                  >
                    {showApiKey ? (
                      <EyeOff className="text-muted-foreground h-4 w-4" />
                    ) : (
                      <Eye className="text-muted-foreground h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="priority">Priority</Label>
                <Input
                  id="priority"
                  type="number"
                  min={1}
                  value={priorityInt}
                  onChange={(e) => setPriorityInt(Number(e.target.value))}
                />
                <p className="text-muted-foreground text-xs">
                  Lower number = higher priority
                </p>
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <Label htmlFor="isActive">Active</Label>
                  <p className="text-muted-foreground text-xs">
                    Enable this supplier immediately
                  </p>
                </div>
                <Switch
                  id="isActive"
                  checked={isActive}
                  onCheckedChange={setIsActive}
                />
              </div>
            </div>

            <div className="flex justify-end gap-4 pt-4">
              <Button type="button" variant="outline" asChild>
                <Link href="/admin/dashboard/suppliers">Cancel</Link>
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Create Supplier
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
