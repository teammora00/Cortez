"use client";

import { useState, useEffect, useMemo } from "react";
import styles from "./page.module.css";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  ExternalLink,
  Plus,
  Minus,
  Trash2,
  LogOut,
  ChevronsUpDown,
  Check,
  Search,
  Eye,
  EyeOff,
  Edit3,
  UploadCloud,
  Image as ImageIcon,
  ImagePlus,
  X,
  RefreshCcw,
  ShoppingBag,
  Package,
  FileText,
  Printer,
  Menu,
  Clock,
  CheckCircle2,
  DollarSign,
  AlertTriangle,
  Users,
  Mail,
} from "lucide-react";

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pendiente por aprobación",
  ACCEPTED: "Aceptado",
  SHIPPING: "Envío en proceso",
  DELIVERED: "Entregado al cliente",
  REJECTED: "Rechazado",
  ARCHIVED: "Archivado",
};

const SHIPPING_LABELS: Record<string, string> = {
  PICKUP: "Retiro en Tienda / Pickup",
  DELIVERY_VALENCIA: "Delivery Local (Valencia)",
  ENVIOS_NACIONALES: "Envío Nacional",
};

const PAYMENT_LABELS: Record<string, string> = {
  PAGO_MOVIL: "Pago Móvil",
  TRANSFERENCIA: "Transferencia Bancaria",
  ZELLE: "Zelle",
  BINANCE: "Binance Pay / USDT",
  EFECTIVO: "Efectivo",
};

function formatDate(dateStr?: string) {
  if (!dateStr) return "—";
  try {
    return new Intl.DateTimeFormat("es-VE", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

function formatEur(value: number) {
  return `€${Number(value || 0).toFixed(2)} EUR`;
}

function formatBs(value: number) {
  return `Bs. ${Number(value || 0).toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function AdminPanel() {
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"ORDENES" | "INVENTARIO" | "CLIENTES">("ORDENES");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Filters & search
  const [orderFilter, setOrderFilter] = useState<
    "ACTIVE" | "PENDING" | "ACCEPTED" | "SHIPPING" | "DELIVERED" | "ARCHIVED"
  >("ACTIVE");
  const [orderSearch, setOrderSearch] = useState("");
  const [inventoryCategory, setInventoryCategory] = useState<"ALL" | "LENTES" | "ACCESORIOS">("ALL");
  const [inventorySearch, setInventorySearch] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [nowTs, setNowTs] = useState<number>(0);

  // Modals
  const [productToDelete, setProductToDelete] = useState<number | null>(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [selectedOrderNote, setSelectedOrderNote] = useState<any | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Login state
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginError, setLoginError] = useState(false);

  // Product form state
  const [newProductName, setNewProductName] = useState("");
  const [newProductColor, setNewProductColor] = useState("");
  const [newProductCollection, setNewProductCollection] = useState("");
  const [newProductPrice, setNewProductPrice] = useState("");
  const [newProductStock, setNewProductStock] = useState("");
  const [newProductDesc, setNewProductDesc] = useState("");
  const [newProductCategory, setNewProductCategory] = useState("LENTES");
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");
  const CATEGORIES = ["LENTES", "ACCESORIOS"];

  const [mainImageFile, setMainImageFile] = useState<File | null>(null);
  const [extraFiles, setExtraFiles] = useState<File[]>([]);
  const [mainImagePreview, setMainImagePreview] = useState("");
  const [extraPreviews, setExtraPreviews] = useState<string[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [existingMainImage, setExistingMainImage] = useState("");
  const [existingExtraImages, setExistingExtraImages] = useState<string[]>([]);

  const fetchData = async () => {
    try {
      const [resOrders, resProducts, resUsers] = await Promise.all([
        fetch("/api/admin/orders", { cache: "no-store" }),
        fetch("/api/products?all=true", { cache: "no-store" }),
        fetch("/api/admin/users", { cache: "no-store" }),
      ]);
      const dataOrders = await resOrders.json();
      const dataProducts = await resProducts.json();
      const dataUsers = await resUsers.json();

      if (dataOrders.orders) {
        setOrders(dataOrders.orders);
        setSelectedOrderNote((prev: any) => {
          if (!prev) return null;
          return dataOrders.orders.find((o: any) => o.id === prev.id) || prev;
        });
      }
      if (dataProducts.products) setProducts(dataProducts.products);
      if (dataUsers.users) setUsers(dataUsers.users);
      setNowTs(Date.now());
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (localStorage.getItem("admin_logged_in") === "true") {
      setIsLoggedIn(true);
      fetchData();
    } else {
      setLoading(false);
    }
  }, []);

  // Auto-refresh orders & inventory in real time without manual button
  useEffect(() => {
    if (!isLoggedIn) return;

    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") {
        fetchData();
      }
    };

    const interval = setInterval(refreshIfVisible, 5000);
    window.addEventListener("focus", refreshIfVisible);
    document.addEventListener("visibilitychange", refreshIfVisible);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refreshIfVisible);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [isLoggedIn]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginUser === "CactusDude" && loginPass === "Teammora00cortez") {
      setIsLoggedIn(true);
      setLoginError(false);
      localStorage.setItem("admin_logged_in", "true");
      setLoading(true);
      fetchData();
    } else {
      setLoginError(true);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("admin_logged_in");
    setIsLoggedIn(false);
    setShowLogoutModal(false);
    setLoginUser("");
    setLoginPass("");
  };

  // Product Form Helpers
  const resetForm = () => {
    setEditId(null);
    setNewProductName("");
    setNewProductColor("");
    setNewProductCollection("");
    setNewProductPrice("");
    setNewProductStock("");
    setNewProductDesc("");
    setNewProductCategory("LENTES");
    setCategoryOpen(false);
    setCategorySearch("");
    setMainImageFile(null);
    setExtraFiles([]);
    setMainImagePreview("");
    setExtraPreviews([]);
    setExistingMainImage("");
    setExistingExtraImages([]);
  };

  const handleOpenNewProduct = () => {
    resetForm();
    setShowProductModal(true);
  };

  const handleEdit = (p: any) => {
    setEditId(p.id);
    setNewProductName(p.name || "");
    setNewProductColor(p.color || "");
    setNewProductCollection(p.collection || "");
    setNewProductPrice(String(p.price ?? ""));
    setNewProductStock(String(p.stock ?? 0));
    setNewProductDesc(p.description || "");
    setNewProductCategory(p.category || "LENTES");
    setExistingMainImage(p.image || "");
    try {
      setExistingExtraImages(JSON.parse(p.images || "[]"));
    } catch {
      setExistingExtraImages([]);
    }
    setMainImageFile(null);
    setExtraFiles([]);
    setMainImagePreview("");
    setExtraPreviews([]);
    setShowProductModal(true);
  };

  const handleExtraFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const newFiles = Array.from(files);
      const newPreviews = newFiles.map((f) => URL.createObjectURL(f));
      setExtraFiles((prev) => [...prev, ...newFiles]);
      setExtraPreviews((prev) => [...prev, ...newPreviews]);
    }
  };

  const handleRemoveNewExtra = (index: number) => {
    setExtraFiles((prev) => prev.filter((_, i) => i !== index));
    setExtraPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRemoveExistingExtra = (index: number) => {
    setExistingExtraImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editId && !mainImageFile) return alert("Debes subir una imagen principal");

    setUploadingFiles(true);
    try {
      let mainImageUrl = existingMainImage;
      const extraUrls: string[] = [...existingExtraImages];

      if (mainImageFile || extraFiles.length > 0) {
        const keyRes = await fetch("/api/upload");
        const keyData = await keyRes.json();
        if (!keyData.key) throw new Error("API Key de ImgBB no encontrada en Vercel.");
        const apiKey = keyData.key;

        const uploadToImgBB = async (file: File) => {
          const fd = new FormData();
          fd.append("image", file);
          const res = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
            method: "POST",
            body: fd,
          });
          const data = await res.json();
          if (!res.ok || !data.success) throw new Error(data.error?.message || "Error de ImgBB");
          return data.data.url;
        };

        if (mainImageFile) {
          mainImageUrl = await uploadToImgBB(mainImageFile);
        }
        for (let i = 0; i < extraFiles.length; i++) {
          extraUrls.push(await uploadToImgBB(extraFiles[i]));
        }
      }

      const productRes = await fetch(editId ? `/api/products/${editId}` : "/api/products", {
        method: editId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newProductName,
          color: newProductColor,
          collection: newProductCollection,
          price: newProductPrice,
          stock: newProductStock,
          description: newProductDesc,
          category: newProductCategory,
          image: mainImageUrl,
          images: JSON.stringify(extraUrls),
        }),
      });
      if (!productRes.ok) throw new Error("Error guardando el producto en la base de datos.");

      setShowProductModal(false);
      resetForm();
      fetchData();
    } catch (error: any) {
      console.error(error);
      alert(`Error guardando producto: ${error.message || error}`);
    } finally {
      setUploadingFiles(false);
    }
  };

  const confirmDeleteProduct = async () => {
    if (productToDelete === null) return;
    try {
      await fetch(`/api/products/${productToDelete}`, { method: "DELETE" });
      fetchData();
    } catch {
      alert("Error eliminando producto");
    } finally {
      setProductToDelete(null);
    }
  };

  const handleUpdateStock = async (id: number, rawStock: number) => {
    const stock = Math.max(0, Math.floor(rawStock || 0));
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, stock } : p)));
    try {
      await fetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock }),
      });
    } catch {
      alert("Error actualizando stock");
      fetchData();
    }
  };

  const handleToggleVisibility = async (id: number, currentVisible: boolean) => {
    try {
      await fetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isVisible: !currentVisible }),
      });
      fetchData();
    } catch {
      alert("Error cambiando visibilidad");
    }
  };

  const handleUpdateOrderStatus = async (id: number, status: string) => {
    try {
      await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
      if (selectedOrderNote && selectedOrderNote.id === id) {
        setSelectedOrderNote({ ...selectedOrderNote, status });
      }
    } catch {
      alert("Error actualizando estado de la orden");
    }
  };

  // Derived stats & filtered lists
  const activeOrders = useMemo(() => orders.filter((o) => o.status !== "ARCHIVED"), [orders]);
  const pendingCount = useMemo(() => orders.filter((o) => o.status === "PENDING").length, [orders]);
  const completedCount = useMemo(
    () => orders.filter((o) => o.status === "ACCEPTED" || o.status === "DELIVERED").length,
    [orders]
  );
  const totalRevenueUsd = useMemo(
    () =>
      orders
        .filter((o) => o.status !== "REJECTED" && o.status !== "ARCHIVED")
        .reduce((acc, o) => acc + Number(o.totalUsd || 0), 0),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus =
        orderFilter === "ACTIVE" ? o.status !== "ARCHIVED" : o.status === orderFilter;
      if (!matchStatus) return false;
      if (!q) return true;
      const haystack = [
        String(o.id),
        `cortez-${o.id}`,
        o.firstName,
        o.lastName,
        `${o.documentType}-${o.documentNumber}`,
        o.paymentReference,
        o.paymentMethod,
        o.paymentBank,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [orders, orderFilter, orderSearch]);

  const totalUnitsInStock = useMemo(
    () => products.reduce((acc, p) => acc + Number(p.stock || 0), 0),
    [products]
  );
  const outOfStockCount = useMemo(() => products.filter((p) => Number(p.stock) <= 0).length, [products]);
  const hiddenCount = useMemo(() => products.filter((p) => !p.isVisible).length, [products]);

  const filteredProducts = useMemo(() => {
    const q = inventorySearch.trim().toLowerCase();
    return products.filter((p) => {
      if (inventoryCategory !== "ALL") {
        if (inventoryCategory === "LENTES" && p.category !== "LENTES" && p.category) return false;
        if (inventoryCategory === "ACCESORIOS" && p.category !== "ACCESORIOS") return false;
      }
      if (!q) return true;
      const haystack = [p.name, p.color, p.collection, p.category]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [products, inventoryCategory, inventorySearch]);

  const getProductInfo = (item: any) => {
    if (item.product) return item.product;
    return products.find((p) => p.id === item.productId) || null;
  };

  // Enriched registered customers with order statistics
  const enrichedUsers = useMemo(() => {
    return users.map((u) => {
      const emailLower = String(u.email || "").toLowerCase();
      const userOrders = orders.filter(
        (o) =>
          o.userId === u.id ||
          (o.email && String(o.email).toLowerCase() === emailLower)
      );
      const validOrders = userOrders.filter(
        (o) => o.status !== "REJECTED" && o.status !== "ARCHIVED"
      );
      const totalSpentUsd = validOrders.reduce(
        (acc, o) => acc + Number(o.totalUsd || 0),
        0
      );
      const lastOrderAt = userOrders.length > 0 ? userOrders[0].createdAt : null;
      return {
        ...u,
        ordersCount: userOrders.length,
        totalSpentUsd,
        lastOrderAt,
      };
    });
  }, [users, orders]);

  const customersWithOrdersCount = useMemo(
    () => enrichedUsers.filter((u) => u.ordersCount > 0).length,
    [enrichedUsers]
  );

  const recentCustomersCount = useMemo(() => {
    if (!nowTs) return 0;
    const sevenDaysAgo = nowTs - 7 * 24 * 60 * 60 * 1000;
    return enrichedUsers.filter((u) => {
      const ts = new Date(u.createdAt).getTime();
      return !isNaN(ts) && ts >= sevenDaysAgo;
    }).length;
  }, [enrichedUsers, nowTs]);

  const registeredRevenueUsd = useMemo(
    () => enrichedUsers.reduce((acc, u) => acc + u.totalSpentUsd, 0),
    [enrichedUsers]
  );

  const filteredUsers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return enrichedUsers;
    return enrichedUsers.filter((u) => {
      const haystack = [String(u.id), `#${u.id}`, u.name, u.email]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [enrichedUsers, customerSearch]);

  if (loading) {
    return (
      <div
        className={styles.adminRoot}
        style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}
      >
        <div style={{ fontSize: "1rem", fontWeight: 600 }}>Cargando panel de administración...</div>
      </div>
    );
  }

  // LOGIN SCREEN
  if (!isLoggedIn) {
    return (
      <div
        className={styles.adminRoot}
        style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", padding: "20px" }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "400px",
            background: "var(--admin-card-bg)",
            borderRadius: "16px",
            boxShadow: "0 14px 36px rgba(0,0,0,0.12)",
            border: "1px solid var(--admin-card-border)",
            overflow: "hidden",
            color: "var(--admin-text)",
          }}
        >
          <div style={{ padding: "28px 24px 20px", borderBottom: "1px solid var(--admin-card-border)" }}>
            <h2 style={{ margin: 0, fontSize: "1.35rem", fontWeight: 800, color: "var(--admin-text)" }}>
              Cortez Admin
            </h2>
            <p style={{ margin: "6px 0 0 0", fontSize: "0.86rem", color: "var(--admin-text-muted)" }}>
              Ingresa tus credenciales para administrar la tienda.
            </p>
          </div>
          <form onSubmit={handleLogin}>
            <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label className={styles.fieldLabel}>Usuario</label>
                <input
                  type="text"
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  placeholder="Ingresa tu usuario"
                  className={styles.adminInput}
                  required
                />
              </div>
              <div>
                <label className={styles.fieldLabel}>Contraseña</label>
                <input
                  type="password"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="••••••••"
                  className={styles.adminInput}
                  required
                />
              </div>
              {loginError && (
                <div style={{ color: "#ef4444", fontSize: "0.85rem", fontWeight: 600 }}>
                  Usuario o contraseña incorrectos.
                </div>
              )}
              <button type="submit" className={styles.primaryBtn} style={{ width: "100%", padding: "12px" }}>
                Entrar al Panel
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.adminRoot}>
      <div className={styles.dashboardShell}>
        {/* MOBILE TOP BAR */}
        <header className={styles.mobileTopBar}>
          <button
            type="button"
            className={styles.iconActionBtn}
            onClick={() => setSidebarOpen(true)}
            aria-label="Abrir menú"
          >
            <Menu size={22} />
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <img src="/logo.png" alt="Cortez" className={styles.brandLogoImg} />
            <span className={styles.brandBadge}>Admin</span>
          </div>
          <button
            type="button"
            className={styles.iconActionBtn}
            onClick={() => setShowLogoutModal(true)}
            aria-label="Cerrar sesión"
            style={{ color: "#ef4444" }}
          >
            <LogOut size={19} />
          </button>
        </header>

        {sidebarOpen && (
          <div className={styles.mobileBackdrop} onClick={() => setSidebarOpen(false)} />
        )}

        {/* LEFT SIDEBAR */}
        <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ""}`}>
          <div>
            <div className={styles.sidebarBrand}>
              <div className={styles.brandRow} style={{ justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <img src="/logo.png" alt="Cortez" className={styles.brandLogoImg} />
                  <span className={styles.brandBadge}>Admin</span>
                </div>
                {sidebarOpen && (
                  <button
                    type="button"
                    className={styles.iconActionBtn}
                    onClick={() => setSidebarOpen(false)}
                    aria-label="Cerrar menú"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>
              <span className={styles.brandSub}>Pedidos, inventario y clientes</span>
            </div>

            <nav className={styles.sidebarNav}>
              <div className={styles.navSectionLabel}>Panel Principal</div>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("ORDENES");
                  setSidebarOpen(false);
                }}
                className={`${styles.navItem} ${activeTab === "ORDENES" ? styles.navItemActive : ""}`}
              >
                <span className={styles.navItemLeft}>
                  <ShoppingBag size={18} />
                  Órdenes
                </span>
                <span className={styles.navBadge}>{activeOrders.length}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("INVENTARIO");
                  setSidebarOpen(false);
                }}
                className={`${styles.navItem} ${activeTab === "INVENTARIO" ? styles.navItemActive : ""}`}
              >
                <span className={styles.navItemLeft}>
                  <Package size={18} />
                  Inventario
                </span>
                <span className={styles.navBadge}>{products.length}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("CLIENTES");
                  setSidebarOpen(false);
                }}
                className={`${styles.navItem} ${activeTab === "CLIENTES" ? styles.navItemActive : ""}`}
              >
                <span className={styles.navItemLeft}>
                  <Users size={18} />
                  Clientes
                </span>
                <span className={styles.navBadge}>{users.length}</span>
              </button>
            </nav>
          </div>

          <div className={styles.sidebarFooter}>
            <Link href="/" className={styles.sidebarFooterLink}>
              <ArrowLeft size={16} />
              Volver a la tienda
            </Link>
            <button
              type="button"
              onClick={() => setShowLogoutModal(true)}
              className={styles.logoutBtn}
            >
              <LogOut size={16} />
              Cerrar Sesión
            </button>
          </div>
        </aside>

        {/* MAIN CONTENT AREA */}
        <main className={styles.mainArea}>
          {/* ================= TAB 1: ÓRDENES ================= */}
          {activeTab === "ORDENES" && (
            <div>
              <div className={styles.pageHeader}>
                <div>
                  <h1 className={styles.pageTitle}>Órdenes</h1>
                  <p className={styles.pageSubtitle}>
                    Revisa pagos, comprobantes y genera notas de entrega listas para PDF.
                  </p>
                </div>
              </div>

              {/* KPI Stats */}
              <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                  <div className={styles.statLabel}>
                    <span>Órdenes activas</span>
                    <ShoppingBag size={15} />
                  </div>
                  <div className={styles.statValue}>{activeOrders.length}</div>
                </div>
                <div className={styles.statCard}>
                  <div className={styles.statLabel}>
                    <span>Pendientes</span>
                    <Clock size={15} />
                  </div>
                  <div className={styles.statValue} style={{ color: "#d97706" }}>
                    {pendingCount}
                  </div>
                </div>
                <div className={styles.statCard}>
                  <div className={styles.statLabel}>
                    <span>Aprobadas / Entreg.</span>
                    <CheckCircle2 size={15} />
                  </div>
                  <div className={styles.statValue} style={{ color: "#10b981" }}>
                    {completedCount}
                  </div>
                </div>
                <div className={styles.statCard}>
                  <div className={styles.statLabel}>
                    <span>Total en ventas</span>
                    <DollarSign size={15} />
                  </div>
                  <div className={styles.statValue}>€{totalRevenueUsd.toFixed(2)}</div>
                </div>
              </div>

              {/* Filters & Search */}
              <div className={styles.toolbar}>
                <div className={styles.filterPills}>
                  {[
                    { id: "ACTIVE", label: "Activas" },
                    { id: "PENDING", label: "Pendientes" },
                    { id: "ACCEPTED", label: "Aceptadas" },
                    { id: "SHIPPING", label: "En envío" },
                    { id: "DELIVERED", label: "Entregadas" },
                    { id: "ARCHIVED", label: "Archivadas" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setOrderFilter(f.id as any)}
                      className={`${styles.filterPill} ${
                        orderFilter === f.id ? styles.filterPillActive : ""
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <div className={styles.searchBox}>
                  <Search size={15} className={styles.searchIcon} />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Buscar por #orden, cliente o ref..."
                    className={styles.searchInput}
                  />
                </div>
              </div>

              {/* Orders Grid */}
              {filteredOrders.length === 0 ? (
                <div className={styles.emptyState}>
                  <ShoppingBag size={40} opacity={0.35} />
                  <div style={{ fontWeight: 700, fontSize: "1rem", color: "var(--admin-text)" }}>
                    No hay órdenes en esta vista
                  </div>
                  <div style={{ fontSize: "0.86rem" }}>
                    Cuando un cliente complete un pedido, aparecerá aquí con su pago y comprobante.
                  </div>
                </div>
              ) : (
                <div className={styles.ordersGrid}>
                  {filteredOrders.map((order) => (
                    <article
                      key={order.id}
                      className={styles.orderCard}
                      style={{ opacity: order.status === "ARCHIVED" ? 0.72 : 1 }}
                    >
                      <div className={styles.orderHeader}>
                        <div className={styles.orderIdGroup}>
                          <span className={styles.orderId}>#CORTEZ-{order.id}</span>
                          <span className={styles.orderDate}>{formatDate(order.createdAt)}</span>
                        </div>
                        <select
                          value={order.status}
                          onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                          className={styles.orderStatusSelect}
                          style={{
                            background:
                              order.status === "PENDING"
                                ? "rgba(245, 158, 11, 0.16)"
                                : order.status === "ACCEPTED"
                                ? "rgba(14, 165, 233, 0.16)"
                                : order.status === "SHIPPING"
                                ? "rgba(99, 102, 241, 0.16)"
                                : order.status === "DELIVERED"
                                ? "rgba(16, 185, 129, 0.16)"
                                : order.status === "ARCHIVED"
                                ? "var(--admin-header-bg)"
                                : "rgba(239, 68, 68, 0.16)",
                            color:
                              order.status === "PENDING"
                                ? "#d97706"
                                : order.status === "ACCEPTED"
                                ? "#0284c7"
                                : order.status === "SHIPPING"
                                ? "#6366f1"
                                : order.status === "DELIVERED"
                                ? "#10b981"
                                : order.status === "ARCHIVED"
                                ? "var(--admin-text-muted)"
                                : "#ef4444",
                          }}
                        >
                          <option value="PENDING">Pendiente</option>
                          <option value="ACCEPTED">Aceptado</option>
                          <option value="SHIPPING">Envío en proceso</option>
                          <option value="DELIVERED">Entregado</option>
                          <option value="REJECTED">Rechazado</option>
                          <option value="ARCHIVED">Archivado</option>
                        </select>
                      </div>

                      <div className={styles.orderTwoCol}>
                        <div className={styles.orderBlock}>
                          <span className={styles.sectionTitle}>Cliente</span>
                          <span className={styles.clientName}>
                            {order.firstName} {order.lastName}
                          </span>
                          <span className={styles.clientSub}>
                            {order.documentType}-{order.documentNumber}
                          </span>
                          {order.email && (
                            <span className={styles.clientSub} style={{ wordBreak: "break-all" }}>
                              {order.email}
                            </span>
                          )}
                        </div>
                        <div className={styles.orderBlock}>
                          <span className={styles.sectionTitle}>Envío / Entrega</span>
                          <span className={styles.clientName} style={{ fontSize: "0.86rem" }}>
                            {SHIPPING_LABELS[order.shippingMethod] || order.shippingMethod}
                          </span>
                          {(order.shippingZone || order.shippingAgency) && (
                            <span className={styles.clientSub}>
                              {order.shippingZone ? `Zona: ${order.shippingZone}` : ""}
                              {order.shippingAgency ? `Agencia: ${order.shippingAgency}` : ""}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Ordered Items */}
                      {Array.isArray(order.items) && order.items.length > 0 && (
                        <div className={styles.orderItemsList}>
                          {order.items.map((item: any) => {
                            const prod = getProductInfo(item);
                            return (
                              <div key={item.id} className={styles.orderItemRow}>
                                <div className={styles.orderItemLeft}>
                                  {prod?.image && (
                                    <img
                                      src={prod.image}
                                      alt={prod.name || "Producto"}
                                      className={styles.orderItemThumb}
                                    />
                                  )}
                                  <div style={{ minWidth: 0 }}>
                                    <div className={styles.orderItemName}>
                                      {prod?.name || `Producto #${item.productId}`}
                                    </div>
                                    <div className={styles.orderItemMeta}>
                                      {prod?.color ? `${prod.color} · ` : ""}Cant: {item.quantity}
                                    </div>
                                  </div>
                                </div>
                                <div style={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                                  €{(Number(item.price || 0) * Number(item.quantity || 1)).toFixed(2)}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Payment + Screenshot */}
                      <div className={styles.paymentBox}>
                        <div className={styles.paymentDetails}>
                          <div className={styles.sectionTitle} style={{ marginBottom: "6px" }}>
                            Reporte de Pago
                          </div>
                          <div className={styles.paymentRow}>
                            <span className={styles.paymentKey}>Método:</span>
                            <span className={styles.paymentVal}>
                              {PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}
                            </span>
                          </div>
                          {order.paymentBank && (
                            <div className={styles.paymentRow}>
                              <span className={styles.paymentKey}>Banco:</span>
                              <span className={styles.paymentVal}>{order.paymentBank}</span>
                            </div>
                          )}
                          {order.paymentPhone && (
                            <div className={styles.paymentRow}>
                              <span className={styles.paymentKey}>Teléfono:</span>
                              <span className={styles.paymentVal}>{order.paymentPhone}</span>
                            </div>
                          )}
                          <div className={styles.paymentRow}>
                            <span className={styles.paymentKey}>Ref / Hash:</span>
                            <span className={styles.paymentVal}>{order.paymentReference || "—"}</span>
                          </div>
                        </div>

                        {order.paymentScreenshot && (
                          <button
                            type="button"
                            onClick={() => setLightboxImage(order.paymentScreenshot)}
                            className={styles.screenshotThumbBtn}
                            title="Ver comprobante en grande"
                          >
                            <img
                              src={order.paymentScreenshot}
                              alt="Comprobante"
                              className={styles.screenshotThumbImg}
                            />
                            <span className={styles.screenshotThumbLabel}>Ver capture</span>
                          </button>
                        )}
                      </div>

                      <div className={styles.orderFooter}>
                        <div className={styles.orderTotalGroup}>
                          <span className={styles.orderTotalUsd}>{formatEur(order.totalUsd)}</span>
                          <span className={styles.orderTotalBs}>{formatBs(order.totalBs)}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedOrderNote(order)}
                          className={styles.noteBtn}
                        >
                          <FileText size={15} />
                          Nota de Entrega
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 2: INVENTARIO ================= */}
          {activeTab === "INVENTARIO" && (
            <div>
              <div className={styles.pageHeader}>
                <div>
                  <h1 className={styles.pageTitle}>Inventario</h1>
                  <p className={styles.pageSubtitle}>
                    Gestiona productos, precios, visibilidad y cantidades disponibles en tiempo real.
                  </p>
                </div>
                <button type="button" onClick={handleOpenNewProduct} className={styles.primaryBtn}>
                  <Plus size={16} />
                  Nuevo Producto
                </button>
              </div>

              {/* Inventory KPIs */}
              <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                  <div className={styles.statLabel}>
                    <span>Total Productos</span>
                    <Package size={15} />
                  </div>
                  <div className={styles.statValue}>{products.length}</div>
                </div>
                <div className={styles.statCard}>
                  <div className={styles.statLabel}>
                    <span>Unidades en stock</span>
                    <CheckCircle2 size={15} />
                  </div>
                  <div className={styles.statValue}>{totalUnitsInStock}</div>
                </div>
                <div className={styles.statCard}>
                  <div className={styles.statLabel}>
                    <span>Agotados (0)</span>
                    <AlertTriangle size={15} />
                  </div>
                  <div className={styles.statValue} style={{ color: outOfStockCount > 0 ? "#ef4444" : undefined }}>
                    {outOfStockCount}
                  </div>
                </div>
                <div className={styles.statCard}>
                  <div className={styles.statLabel}>
                    <span>Ocultos</span>
                    <EyeOff size={15} />
                  </div>
                  <div className={styles.statValue}>{hiddenCount}</div>
                </div>
              </div>

              {/* Toolbar */}
              <div className={styles.toolbar}>
                <div className={styles.filterPills}>
                  {[
                    { id: "ALL", label: "Todos" },
                    { id: "LENTES", label: "Lentes" },
                    { id: "ACCESORIOS", label: "Accesorios" },
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setInventoryCategory(c.id as any)}
                      className={`${styles.filterPill} ${
                        inventoryCategory === c.id ? styles.filterPillActive : ""
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <div className={styles.searchBox}>
                  <Search size={15} className={styles.searchIcon} />
                  <input
                    type="text"
                    value={inventorySearch}
                    onChange={(e) => setInventorySearch(e.target.value)}
                    placeholder="Buscar producto, color o colección..."
                    className={styles.searchInput}
                  />
                </div>
              </div>

              {/* Products Table */}
              {filteredProducts.length === 0 ? (
                <div className={styles.emptyState}>
                  <Package size={40} opacity={0.35} />
                  <div style={{ fontWeight: 700, fontSize: "1rem", color: "var(--admin-text)" }}>
                    No hay productos en el inventario
                  </div>
                  <button type="button" onClick={handleOpenNewProduct} className={styles.primaryBtn}>
                    <Plus size={16} /> Agregar primer producto
                  </button>
                </div>
              ) : (
                <div className={styles.tableWrapper}>
                  <table className={styles.adminTable}>
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th>Categoría</th>
                        <th>Precio</th>
                        <th style={{ textAlign: "center" }}>Cantidad disponible</th>
                        <th>Estado</th>
                        <th style={{ textAlign: "right" }}>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((p) => {
                        const qty = Number(p.stock || 0);
                        return (
                          <tr key={p.id} style={{ opacity: p.isVisible ? 1 : 0.6 }}>
                            <td>
                              <div className={styles.productCell}>
                                <img src={p.image} alt={p.name} className={styles.productThumb} />
                                <div>
                                  <div style={{ fontWeight: 700, fontSize: "0.94rem" }}>
                                    {p.name}
                                    {!p.isVisible && (
                                      <span
                                        style={{
                                          color: "#ef4444",
                                          fontSize: "0.68rem",
                                          fontWeight: 700,
                                          marginLeft: "6px",
                                        }}
                                      >
                                        OCULTO
                                      </span>
                                    )}
                                  </div>
                                  <div style={{ fontSize: "0.78rem", color: "var(--admin-text-muted)" }}>
                                    {[p.color, p.collection].filter(Boolean).join(" · ") || "Sin variante"}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--admin-text-muted)" }}>
                              {p.category || "LENTES"}
                            </td>
                            <td style={{ fontWeight: 700 }}>{Number(p.price || 0).toFixed(2)} €</td>
                            <td style={{ textAlign: "center" }}>
                              <div className={styles.stockStepper}>
                                <button
                                  type="button"
                                  className={styles.stepperBtn}
                                  disabled={qty <= 0}
                                  onClick={() => handleUpdateStock(p.id, qty - 1)}
                                  aria-label="Restar unidad"
                                >
                                  <Minus size={14} />
                                </button>
                                <input
                                  type="number"
                                  min={0}
                                  value={qty}
                                  onWheel={(e) => e.currentTarget.blur()}
                                  onChange={(e) => handleUpdateStock(p.id, Number(e.target.value))}
                                  className={styles.stepperInput}
                                />
                                <button
                                  type="button"
                                  className={styles.stepperBtn}
                                  onClick={() => handleUpdateStock(p.id, qty + 1)}
                                  aria-label="Sumar unidad"
                                >
                                  <Plus size={14} />
                                </button>
                              </div>
                            </td>
                            <td>
                              {qty <= 0 ? (
                                <span className={`${styles.statusBadge} ${styles.badgeOutStock}`}>
                                  Agotado
                                </span>
                              ) : qty <= 3 ? (
                                <span className={`${styles.statusBadge} ${styles.badgeLowStock}`}>
                                  Stock bajo
                                </span>
                              ) : (
                                <span className={`${styles.statusBadge} ${styles.badgeInStock}`}>
                                  Disponible
                                </span>
                              )}
                            </td>
                            <td>
                              <div style={{ display: "flex", gap: "4px", justifyContent: "flex-end" }}>
                                <button
                                  type="button"
                                  onClick={() => handleEdit(p)}
                                  className={styles.iconActionBtn}
                                  title="Editar producto"
                                >
                                  <Edit3 size={17} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleVisibility(p.id, p.isVisible)}
                                  className={styles.iconActionBtn}
                                  style={{ color: p.isVisible ? "#10b981" : "var(--admin-text-muted)" }}
                                  title={p.isVisible ? "Ocultar en tienda" : "Mostrar en tienda"}
                                >
                                  {p.isVisible ? <Eye size={17} /> : <EyeOff size={17} />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setProductToDelete(p.id)}
                                  className={styles.iconActionBtn}
                                  style={{ color: "#ef4444" }}
                                  title="Eliminar producto"
                                >
                                  <Trash2 size={17} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 3: CLIENTES REGISTRADOS ================= */}
          {activeTab === "CLIENTES" && (
            <div>
              <div className={styles.pageHeader}>
                <div>
                  <h1 className={styles.pageTitle}>Clientes Registrados</h1>
                  <p className={styles.pageSubtitle}>
                    Lista en vivo de cuentas creadas en la tienda web, correos de contacto e historial de compras.
                  </p>
                </div>
              </div>

              {/* Customers KPIs */}
              <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                  <div className={styles.statLabel}>
                    <span>Total registrados</span>
                    <Users size={15} />
                  </div>
                  <div className={styles.statValue}>{users.length}</div>
                </div>
                <div className={styles.statCard}>
                  <div className={styles.statLabel}>
                    <span>Con compras</span>
                    <ShoppingBag size={15} />
                  </div>
                  <div className={styles.statValue} style={{ color: "#10b981" }}>
                    {customersWithOrdersCount}
                  </div>
                </div>
                <div className={styles.statCard}>
                  <div className={styles.statLabel}>
                    <span>Nuevos (7 días)</span>
                    <Clock size={15} />
                  </div>
                  <div className={styles.statValue}>{recentCustomersCount}</div>
                </div>
                <div className={styles.statCard}>
                  <div className={styles.statLabel}>
                    <span>Compras registrados</span>
                    <DollarSign size={15} />
                  </div>
                  <div className={styles.statValue}>€{registeredRevenueUsd.toFixed(2)}</div>
                </div>
              </div>

              {/* Search Toolbar */}
              <div className={styles.toolbar}>
                <div style={{ fontSize: "0.86rem", color: "var(--admin-text-muted)", fontWeight: 600 }}>
                  Mostrando {filteredUsers.length} de {users.length} cliente(s)
                </div>
                <div className={styles.searchBox}>
                  <Search size={15} className={styles.searchIcon} />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Buscar por nombre, correo o #ID..."
                    className={styles.searchInput}
                  />
                </div>
              </div>

              {/* Customers Table */}
              {filteredUsers.length === 0 ? (
                <div className={styles.emptyState}>
                  <Users size={40} opacity={0.35} />
                  <div style={{ fontWeight: 700, fontSize: "1rem", color: "var(--admin-text)" }}>
                    {users.length === 0
                      ? "Aún no hay clientes registrados en la web"
                      : "No se encontraron clientes con esa búsqueda"}
                  </div>
                  <div style={{ fontSize: "0.86rem" }}>
                    Cuando un usuario cree una cuenta en /account, aparecerá aquí automáticamente.
                  </div>
                </div>
              ) : (
                <div className={styles.tableWrapper}>
                  <table className={styles.adminTable}>
                    <thead>
                      <tr>
                        <th>Cliente</th>
                        <th>Correo Electrónico</th>
                        <th>Fecha de Registro</th>
                        <th style={{ textAlign: "center" }}>Órdenes</th>
                        <th>Total Comprado</th>
                        <th>Última Compra</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map((u) => {
                        const initials = String(u.name || "C")
                          .trim()
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((part) => part[0]?.toUpperCase() || "")
                          .join("");

                        return (
                          <tr key={u.id}>
                            <td>
                              <div className={styles.productCell}>
                                <div
                                  style={{
                                    width: "40px",
                                    height: "40px",
                                    borderRadius: "50%",
                                    background: "var(--admin-active-bg)",
                                    color: "var(--admin-active-text)",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontWeight: 800,
                                    fontSize: "0.84rem",
                                    flexShrink: 0,
                                  }}
                                >
                                  {initials || "C"}
                                </div>
                                <div>
                                  <div style={{ fontWeight: 700, fontSize: "0.94rem" }}>
                                    {u.name}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: "0.75rem",
                                      color: "var(--admin-text-muted)",
                                    }}
                                  >
                                    ID #{u.id}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <a
                                href={`mailto:${u.email}`}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "6px",
                                  color: "var(--admin-text)",
                                  textDecoration: "none",
                                  fontWeight: 500,
                                }}
                              >
                                <Mail size={14} style={{ color: "var(--admin-text-muted)" }} />
                                {u.email}
                              </a>
                            </td>
                            <td style={{ fontSize: "0.84rem", color: "var(--admin-text-muted)" }}>
                              {formatDate(u.createdAt)}
                            </td>
                            <td style={{ textAlign: "center" }}>
                              <span
                                className={`${styles.statusBadge} ${
                                  u.ordersCount > 0 ? styles.badgeInStock : ""
                                }`}
                                style={
                                  u.ordersCount === 0
                                    ? {
                                        background: "var(--admin-header-bg)",
                                        color: "var(--admin-text-muted)",
                                      }
                                    : undefined
                                }
                              >
                                {u.ordersCount}
                              </span>
                            </td>
                            <td style={{ fontWeight: 700 }}>
                              €{Number(u.totalSpentUsd || 0).toFixed(2)}
                            </td>
                            <td style={{ fontSize: "0.84rem", color: "var(--admin-text-muted)" }}>
                              {u.lastOrderAt ? formatDate(u.lastOrderAt) : "Sin compras"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ================= NOTA DE ENTREGA MODAL (PRINTABLE PDF) ================= */}
      {selectedOrderNote && (
        <div className={styles.noteModalOverlay}>
          <div className={styles.noteModalToolbar}>
            <span style={{ color: "#ffffff", fontWeight: 700, fontSize: "0.95rem" }}>
              Vista previa — Nota de Entrega #CORTEZ-{selectedOrderNote.id}
            </span>
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                onClick={() => window.print()}
                className={styles.primaryBtn}
                style={{ background: "#d97706", color: "#ffffff" }}
              >
                <Printer size={16} />
                Imprimir / Guardar PDF
              </button>
              <button
                type="button"
                onClick={() => setSelectedOrderNote(null)}
                className={styles.secondaryBtn}
                style={{ background: "#1f2937", color: "#ffffff", borderColor: "#374151" }}
              >
                <X size={16} />
                Cerrar
              </button>
            </div>
          </div>

          <div className={styles.noteSheet}>
            {/* Dark Header */}
            <div className={styles.noteHeader}>
              <div className={styles.noteHeaderLeft}>
                <div className={styles.noteLogoBox}>
                  <img src="/logo.png" alt="Cortez" className={styles.noteLogoImg} />
                </div>
                <div>
                  <h2 className={styles.noteBrandTitle}>CORTEZ</h2>
                  <div className={styles.noteBrandSub}>EYEWEAR &amp; ACCESSORIES</div>
                </div>
              </div>
              <div className={styles.noteHeaderRight}>
                <div className={styles.noteOrderCode}>#CORTEZ-{selectedOrderNote.id}</div>
                <div className={styles.noteDateText}>
                  Fecha: {formatDate(selectedOrderNote.createdAt)}
                </div>
                <div className={styles.noteStatusText}>
                  Estado: {STATUS_LABELS[selectedOrderNote.status] || selectedOrderNote.status}
                </div>
              </div>
            </div>

            <div className={styles.noteAccentBar} />

            {/* Paper Body */}
            <div className={styles.noteBody}>
              {/* 1. DATOS DEL CLIENTE */}
              <section>
                <div className={styles.noteSectionHeader}>
                  <div className={styles.noteSectionBar} />
                  <h3 className={styles.noteSectionTitle}>1. Datos del Cliente</h3>
                </div>
                <div className={styles.noteGridTable}>
                  <div className={styles.noteGridKey}>Nombre y Apellido:</div>
                  <div className={styles.noteGridVal}>
                    {selectedOrderNote.firstName} {selectedOrderNote.lastName}
                  </div>
                  <div className={styles.noteGridKey}>Cédula / ID:</div>
                  <div className={styles.noteGridVal}>
                    {selectedOrderNote.documentType}-{selectedOrderNote.documentNumber}
                  </div>
                  {selectedOrderNote.email && (
                    <>
                      <div className={styles.noteGridKey}>Correo Electrónico:</div>
                      <div className={styles.noteGridVal}>{selectedOrderNote.email}</div>
                    </>
                  )}
                  {selectedOrderNote.paymentPhone && (
                    <>
                      <div className={styles.noteGridKey}>Teléfono / WhatsApp:</div>
                      <div className={styles.noteGridVal}>{selectedOrderNote.paymentPhone}</div>
                    </>
                  )}
                </div>
              </section>

              {/* 2. DIRECCIÓN Y DATOS DEL ENVÍO */}
              <section>
                <div className={styles.noteSectionHeader}>
                  <div className={styles.noteSectionBar} />
                  <h3 className={styles.noteSectionTitle}>2. Dirección y Datos del Envío</h3>
                </div>
                <div className={styles.noteGridTable}>
                  <div className={styles.noteGridKey}>Modalidad:</div>
                  <div className={styles.noteGridVal}>
                    {SHIPPING_LABELS[selectedOrderNote.shippingMethod] ||
                      selectedOrderNote.shippingMethod}
                  </div>
                  {selectedOrderNote.shippingZone && (
                    <>
                      <div className={styles.noteGridKey}>Zona de Delivery:</div>
                      <div className={styles.noteGridVal}>{selectedOrderNote.shippingZone}</div>
                    </>
                  )}
                  {selectedOrderNote.shippingAgency && (
                    <>
                      <div className={styles.noteGridKey}>Agencia de Envío:</div>
                      <div className={styles.noteGridVal}>{selectedOrderNote.shippingAgency}</div>
                    </>
                  )}
                </div>
              </section>

              {/* 3. REPORTE DE PAGO */}
              <section>
                <div className={styles.noteSectionHeader}>
                  <div className={styles.noteSectionBar} />
                  <h3 className={styles.noteSectionTitle}>3. Reporte de Pago</h3>
                </div>
                <div className={styles.noteGridTable}>
                  <div className={styles.noteGridKey}>Método de Pago:</div>
                  <div className={styles.noteGridVal}>
                    {PAYMENT_LABELS[selectedOrderNote.paymentMethod] ||
                      selectedOrderNote.paymentMethod}
                  </div>
                  {selectedOrderNote.paymentBank && (
                    <>
                      <div className={styles.noteGridKey}>Banco Emisor:</div>
                      <div className={styles.noteGridVal}>{selectedOrderNote.paymentBank}</div>
                    </>
                  )}
                  {selectedOrderNote.paymentPhone && (
                    <>
                      <div className={styles.noteGridKey}>Teléfono Emisor:</div>
                      <div className={styles.noteGridVal}>{selectedOrderNote.paymentPhone}</div>
                    </>
                  )}
                  {selectedOrderNote.paymentDestDocument && (
                    <>
                      <div className={styles.noteGridKey}>Documento Destino:</div>
                      <div className={styles.noteGridVal}>
                        {selectedOrderNote.paymentDestDocument}
                      </div>
                    </>
                  )}
                  <div className={styles.noteGridKey}>N° Referencia / Hash:</div>
                  <div className={styles.noteGridVal}>
                    {selectedOrderNote.paymentReference || "—"}
                  </div>
                </div>

                {selectedOrderNote.paymentScreenshot && (
                  <div className={styles.notePaymentScreenshotRow}>
                    <img
                      src={selectedOrderNote.paymentScreenshot}
                      alt="Comprobante de pago"
                      className={styles.noteScreenshotImg}
                    />
                    <div style={{ fontSize: "0.8rem", color: "#374151" }}>
                      <strong>Comprobante adjunto</strong>
                      <div style={{ marginTop: "4px", wordBreak: "break-all", color: "#6b7280" }}>
                        {selectedOrderNote.paymentScreenshot}
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* 4. PRODUCTOS ORDENADOS */}
              <section>
                <div className={styles.noteSectionHeader}>
                  <div className={styles.noteSectionBar} />
                  <h3 className={styles.noteSectionTitle}>4. Productos Ordenados</h3>
                </div>
                <div className={styles.noteProductsList}>
                  {Array.isArray(selectedOrderNote.items) && selectedOrderNote.items.length > 0 ? (
                    selectedOrderNote.items.map((item: any) => {
                      const prod = getProductInfo(item);
                      const unit = Number(item.price || 0);
                      const qty = Number(item.quantity || 1);
                      return (
                        <div key={item.id} className={styles.noteProductCard}>
                          <div className={styles.noteProductLeft}>
                            {prod?.image && (
                              <img
                                src={prod.image}
                                alt={prod.name || "Producto"}
                                className={styles.noteProductThumb}
                              />
                            )}
                            <div>
                              <div className={styles.noteProductName}>
                                {prod?.name || `Producto #${item.productId}`}
                              </div>
                              <div className={styles.noteProductMeta}>
                                {prod?.color ? `Color: ${prod.color} | ` : ""}
                                {prod?.collection ? `${prod.collection} | ` : ""}
                                Cantidad: {qty}
                              </div>
                              <div className={styles.noteProductMeta}>
                                Precio unitario: {formatEur(unit)}
                              </div>
                            </div>
                          </div>
                          <div className={styles.noteProductTotal}>{formatEur(unit * qty)}</div>
                        </div>
                      );
                    })
                  ) : (
                    <div className={styles.noteProductMeta}>
                      Sin detalle de productos registrado.
                    </div>
                  )}
                </div>
              </section>

              {/* Dark Summary Box */}
              <div className={styles.noteSummaryBox}>
                <div className={styles.noteSummarySub}>
                  Subtotal: {formatEur(selectedOrderNote.totalUsd)} | Envío:{" "}
                  {SHIPPING_LABELS[selectedOrderNote.shippingMethod] ||
                    selectedOrderNote.shippingMethod}
                </div>
                <div className={styles.noteSummaryTotal}>
                  TOTAL DEL PEDIDO: {formatEur(selectedOrderNote.totalUsd)}
                </div>
                <div className={styles.noteSummaryBs}>
                  Equivalente BCV: {formatBs(selectedOrderNote.totalBs)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= SCREENSHOT LIGHTBOX ================= */}
      {lightboxImage && (
        <div className={styles.modalBackdrop} onClick={() => setLightboxImage(null)}>
          <div className={styles.lightboxCard} onClick={(e) => e.stopPropagation()}>
            <img src={lightboxImage} alt="Comprobante de pago" className={styles.lightboxImg} />
            <div className={styles.lightboxActions}>
              <a
                href={lightboxImage}
                target="_blank"
                rel="noreferrer"
                className={styles.primaryBtn}
                style={{ textDecoration: "none" }}
              >
                <ExternalLink size={15} /> Abrir original
              </a>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className={styles.secondaryBtn}
              >
                <X size={15} /> Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= ADD / EDIT PRODUCT MODAL ================= */}
      {showProductModal && (
        <div className={styles.modalBackdrop}>
          <div className={styles.formModalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.formModalHeader}>
              <h3 className={styles.formModalTitle}>
                {editId ? "Editar Producto" : "Nuevo Producto"}
              </h3>
              <button
                type="button"
                className={styles.iconActionBtn}
                onClick={() => {
                  setShowProductModal(false);
                  resetForm();
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className={styles.formModalBody}>
              <div>
                <label className={styles.fieldLabel}>Nombre *</label>
                <input
                  required
                  placeholder="Ej. Cortez Aviator"
                  className={styles.adminInput}
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                />
              </div>

              <div className={styles.formRowTwo}>
                <div>
                  <label className={styles.fieldLabel}>Color</label>
                  <input
                    placeholder="Ej. Gold & Dark"
                    className={styles.adminInput}
                    value={newProductColor}
                    onChange={(e) => setNewProductColor(e.target.value)}
                  />
                </div>
                <div>
                  <label className={styles.fieldLabel}>Colección</label>
                  <input
                    placeholder="Ej. Weird & Cool"
                    className={styles.adminInput}
                    value={newProductCollection}
                    onChange={(e) => setNewProductCollection(e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.formRowTwo}>
                <div>
                  <label className={styles.fieldLabel}>Precio (€) *</label>
                  <input
                    required
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0.00"
                    className={styles.adminInput}
                    value={newProductPrice}
                    onWheel={(e) => e.currentTarget.blur()}
                    onChange={(e) => setNewProductPrice(e.target.value)}
                  />
                </div>
                <div>
                  <label className={styles.fieldLabel}>Stock disponible *</label>
                  <input
                    required
                    type="number"
                    min={0}
                    placeholder="0"
                    className={styles.adminInput}
                    value={newProductStock}
                    onWheel={(e) => e.currentTarget.blur()}
                    onChange={(e) => setNewProductStock(e.target.value)}
                  />
                </div>
              </div>

              {/* Category dropdown */}
              <div style={{ position: "relative" }}>
                <label className={styles.fieldLabel}>Categoría</label>
                <button
                  type="button"
                  onClick={() => setCategoryOpen(!categoryOpen)}
                  className={styles.adminInput}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    cursor: "pointer",
                    textAlign: "left",
                    fontWeight: 500,
                  }}
                >
                  <span>{newProductCategory || "Seleccionar categoría..."}</span>
                  <ChevronsUpDown size={16} opacity={0.6} />
                </button>
                {categoryOpen && (
                  <div
                    style={{
                      position: "absolute",
                      top: "100%",
                      left: 0,
                      width: "100%",
                      marginTop: "4px",
                      background: "var(--admin-card-bg)",
                      border: "1px solid var(--admin-card-border)",
                      borderRadius: "8px",
                      boxShadow: "0 10px 25px rgba(0,0,0,0.25)",
                      zIndex: 50,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        padding: "8px 12px",
                        borderBottom: "1px solid var(--admin-card-border)",
                      }}
                    >
                      <Search size={15} opacity={0.5} style={{ marginRight: "8px" }} />
                      <input
                        placeholder="Buscar categoría..."
                        value={categorySearch}
                        onChange={(e) => setCategorySearch(e.target.value)}
                        style={{
                          border: "none",
                          outline: "none",
                          width: "100%",
                          fontSize: "0.86rem",
                          background: "transparent",
                          color: "var(--admin-input-text)",
                        }}
                      />
                    </div>
                    <div style={{ padding: "4px" }}>
                      {CATEGORIES.filter((c) =>
                        c.toLowerCase().includes(categorySearch.toLowerCase())
                      ).map((cat) => (
                        <div
                          key={cat}
                          onClick={() => {
                            setNewProductCategory(cat);
                            setCategoryOpen(false);
                            setCategorySearch("");
                          }}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            padding: "8px 10px",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontSize: "0.85rem",
                            color: "var(--admin-text)",
                            background:
                              newProductCategory === cat ? "var(--admin-header-bg)" : "transparent",
                          }}
                        >
                          <Check
                            size={15}
                            style={{ marginRight: "8px", opacity: newProductCategory === cat ? 1 : 0 }}
                          />
                          {cat}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className={styles.fieldLabel}>Descripción (Opcional)</label>
                <textarea
                  placeholder="Describe materiales, medidas o detalles..."
                  className={styles.adminInput}
                  style={{ minHeight: "76px", resize: "vertical" }}
                  value={newProductDesc}
                  onChange={(e) => setNewProductDesc(e.target.value)}
                />
              </div>

              {/* Photo Upload Section */}
              <div className={styles.photoUploadSection}>
                <div className={styles.photoSectionHeader}>
                  <div className={styles.photoSectionTitle}>
                    <ImageIcon size={16} />
                    Fotografías del Producto
                  </div>
                </div>

                <div className={styles.photoUploadBox}>
                  <div className={styles.photoUploadLabel}>
                    <span>Foto Principal</span>
                    {!editId ? (
                      <span className={styles.photoBadgeRequired}>Obligatoria</span>
                    ) : (
                      <span className={styles.photoBadgeOptional}>Requerida</span>
                    )}
                  </div>

                  {mainImagePreview || existingMainImage ? (
                    <div className={styles.mainPreviewCard}>
                      <div className={styles.mainPreviewImgWrapper}>
                        <img
                          src={mainImagePreview || existingMainImage}
                          alt="Foto Principal"
                          className={styles.mainPreviewImg}
                        />
                      </div>
                      <div className={styles.mainPreviewInfo}>
                        <span className={styles.mainPreviewBadge}>
                          <Check size={14} />{" "}
                          {mainImagePreview ? "Foto nueva seleccionada" : "Foto guardada"}
                        </span>
                        <div className={styles.mainPreviewActions}>
                          <label htmlFor="main-image-upload" className={styles.photoActionBtn}>
                            <RefreshCcw size={13} />
                            Cambiar
                          </label>
                          {mainImagePreview && (
                            <button
                              type="button"
                              onClick={() => {
                                setMainImageFile(null);
                                setMainImagePreview("");
                              }}
                              className={`${styles.photoActionBtn} ${styles.photoActionBtnDanger}`}
                            >
                              <X size={13} />
                              Deshacer
                            </button>
                          )}
                        </div>
                      </div>
                      <input
                        id="main-image-upload"
                        type="file"
                        accept="image/*"
                        style={{ display: "none" }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setMainImageFile(file);
                            setMainImagePreview(URL.createObjectURL(file));
                          }
                        }}
                      />
                    </div>
                  ) : (
                    <div>
                      <label htmlFor="main-image-upload" className={styles.dropzoneCard}>
                        <div className={styles.dropzoneIconWrapper}>
                          <UploadCloud size={22} />
                        </div>
                        <span className={styles.dropzonePrompt}>Subir Foto Principal</span>
                        <span className={styles.dropzoneHint}>Haz clic aquí para seleccionar</span>
                      </label>
                      <input
                        id="main-image-upload"
                        required={!editId}
                        type="file"
                        accept="image/*"
                        style={{ display: "none" }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setMainImageFile(file);
                            setMainImagePreview(URL.createObjectURL(file));
                          }
                        }}
                      />
                    </div>
                  )}
                </div>

                <div className={styles.photoUploadBox}>
                  <div className={styles.photoUploadLabel}>
                    <span>Galería Secundaria</span>
                    <span className={styles.photoBadgeOptional}>
                      {existingExtraImages.length + extraPreviews.length} foto(s)
                    </span>
                  </div>

                  <div className={styles.galleryGrid}>
                    {existingExtraImages.map((url, i) => (
                      <div key={`existing-${i}`} className={styles.galleryItem}>
                        <img src={url} alt={`Galería guardada ${i + 1}`} />
                        <button
                          type="button"
                          onClick={() => handleRemoveExistingExtra(i)}
                          className={styles.galleryRemoveBtn}
                          aria-label="Eliminar foto"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                    {extraPreviews.map((url, i) => (
                      <div key={`new-${i}`} className={styles.galleryItem}>
                        <img src={url} alt={`Galería nueva ${i + 1}`} />
                        <button
                          type="button"
                          onClick={() => handleRemoveNewExtra(i)}
                          className={styles.galleryRemoveBtn}
                          aria-label="Quitar foto"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                    <label htmlFor="gallery-images-upload" className={styles.galleryAddBtn}>
                      <ImagePlus size={19} />
                      <span style={{ fontSize: "0.66rem", fontWeight: 600 }}>Añadir</span>
                    </label>
                  </div>

                  <input
                    id="gallery-images-upload"
                    type="file"
                    accept="image/*"
                    multiple
                    style={{ display: "none" }}
                    onChange={handleExtraFilesChange}
                  />
                </div>
              </div>

              <div style={{ display: "flex", gap: "10px", marginTop: "8px" }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowProductModal(false);
                    resetForm();
                  }}
                  className={styles.secondaryBtn}
                  style={{ flex: 1 }}
                  disabled={uploadingFiles}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={styles.primaryBtn}
                  style={{ flex: 2 }}
                  disabled={uploadingFiles}
                >
                  {uploadingFiles ? (
                    "Guardando..."
                  ) : (
                    <>
                      <Save size={16} />
                      {editId ? "Guardar Cambios" : "Crear Producto"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= DELETE CONFIRMATION MODAL ================= */}
      {productToDelete !== null && (
        <div className={styles.modalBackdrop}>
          <div className={styles.modalCard}>
            <Trash2 size={42} color="#ef4444" style={{ margin: "0 auto 14px" }} />
            <h3 className={styles.modalTitle}>¿Eliminar Producto?</h3>
            <p className={styles.modalText}>
              Esta acción no se puede deshacer. El producto será borrado permanentemente.
            </p>
            <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
              <button
                type="button"
                onClick={() => setProductToDelete(null)}
                className={styles.modalCancelBtn}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmDeleteProduct}
                style={{
                  padding: "10px 20px",
                  background: "#ef4444",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Sí, Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= LOGOUT CONFIRMATION MODAL ================= */}
      {showLogoutModal && (
        <div className={styles.modalBackdrop}>
          <div className={styles.modalCard}>
            <LogOut size={42} style={{ margin: "0 auto 14px", color: "var(--admin-text)" }} />
            <h3 className={styles.modalTitle}>¿Cerrar Sesión?</h3>
            <p className={styles.modalText}>
              Tendrás que volver a ingresar tus credenciales para administrar la tienda.
            </p>
            <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className={styles.modalCancelBtn}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className={styles.primaryBtn}
              >
                Sí, Salir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
