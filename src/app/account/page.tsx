"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import styles from "./page.module.css";
import { LogOut, ShoppingBag, ArrowLeft } from "lucide-react";

const STATUS_META: Record<string, { label: string; bg: string; color: string }> = {
  PENDING: { label: "Pendiente", bg: "rgba(245, 158, 11, 0.16)", color: "#d97706" },
  ACCEPTED: { label: "Aprobado", bg: "rgba(14, 165, 233, 0.16)", color: "#0284c7" },
  SHIPPING: { label: "En envío", bg: "rgba(99, 102, 241, 0.16)", color: "#6366f1" },
  DELIVERED: { label: "Entregado", bg: "rgba(16, 185, 129, 0.16)", color: "#10b981" },
  REJECTED: { label: "Rechazado", bg: "rgba(239, 68, 68, 0.16)", color: "#ef4444" },
  ARCHIVED: { label: "Archivado", bg: "rgba(113, 113, 122, 0.18)", color: "#71717a" },
};

function formatDate(dateStr?: string) {
  if (!dateStr) return "";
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

export default function AccountPage() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{ id: number; name: string; email: string } | null>(null);
  const [orders, setOrders] = useState<any[]>([]);

  // Auth view: login | register | forgot | reset
  const [mode, setMode] = useState<"login" | "register" | "forgot" | "reset">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSession = async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      setUser(data.user || null);
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
  }, []);

  const clearAlerts = () => {
    setError("");
    setSuccess("");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo iniciar sesión.");
        return;
      }
      await loadSession();
    } catch {
      setError("Error de conexión. Intenta nuevamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo crear la cuenta.");
        return;
      }
      await loadSession();
    } catch {
      setError("Error de conexión. Intenta nuevamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo enviar el código.");
        return;
      }
      setSuccess(data.message || "Código enviado a tu correo electrónico.");
      setMode("reset");
    } catch {
      setError("Error de conexión. Intenta nuevamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: resetCode, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Código inválido o expirado.");
        return;
      }
      setSuccess("Contraseña actualizada. Iniciando sesión...");
      setResetCode("");
      setNewPassword("");
      await loadSession();
    } catch {
      setError("Error de conexión. Intenta nuevamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setOrders([]);
    setPassword("");
    setMode("login");
    clearAlerts();
  };

  return (
    <div>
      <Navbar />
      <main className={styles.pageWrapper}>
        {loading ? (
          <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--text-secondary)" }}>
            Cargando cuenta...
          </div>
        ) : user ? (
          <div className={styles.accountContainer}>
            <div className={styles.profileCard}>
              <div>
                <h1 className={styles.profileName}>Hola, {user.name}</h1>
                <div className={styles.profileEmail}>{user.email}</div>
              </div>
              <button type="button" onClick={handleLogout} className={styles.logoutBtn}>
                <LogOut size={16} />
                Cerrar Sesión
              </button>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 className={styles.sectionHeading}>Mis Pedidos ({orders.length})</h2>
              <Link
                href="/"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "0.86rem",
                  fontWeight: 600,
                  color: "var(--text-secondary)",
                }}
              >
                <ArrowLeft size={15} /> Ir a la tienda
              </Link>
            </div>

            {orders.length === 0 ? (
              <div className={styles.emptyOrders}>
                <ShoppingBag size={40} opacity={0.4} />
                <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>
                  Aún no tienes pedidos registrados
                </div>
                <Link href="/" className={styles.submitBtn} style={{ maxWidth: "220px", textAlign: "center" }}>
                  Explorar Catálogo
                </Link>
              </div>
            ) : (
              <div className={styles.ordersList}>
                {orders.map((order) => {
                  const st = STATUS_META[order.status] || {
                    label: order.status,
                    bg: "rgba(113,113,122,0.16)",
                    color: "#71717a",
                  };
                  return (
                    <div key={order.id} className={styles.orderCard}>
                      <div className={styles.orderTop}>
                        <div>
                          <div className={styles.orderCode}>#CORTEZ-{order.id}</div>
                          <div className={styles.orderDate}>{formatDate(order.createdAt)}</div>
                        </div>
                        <span
                          className={styles.statusPill}
                          style={{ background: st.bg, color: st.color }}
                        >
                          {st.label}
                        </span>
                      </div>

                      <div className={styles.orderItems}>
                        {Array.isArray(order.items) &&
                          order.items.map((item: any) => (
                            <div key={item.id} className={styles.orderItem}>
                              <span>
                                <strong>{item.product?.name || `Producto #${item.productId}`}</strong>{" "}
                                <span style={{ color: "var(--text-secondary)" }}>
                                  × {item.quantity}
                                </span>
                              </span>
                              <span style={{ fontWeight: 700 }}>
                                €{(Number(item.price) * Number(item.quantity)).toFixed(2)}
                              </span>
                            </div>
                          ))}
                      </div>

                      <div className={styles.orderBottom}>
                        <span style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                          Ref: <strong>{order.paymentReference}</strong>
                        </span>
                        <div style={{ textAlign: "right" }}>
                          <div className={styles.orderTotal}>
                            €{Number(order.totalUsd).toFixed(2)} EUR
                          </div>
                          <div className={styles.orderBs}>
                            Bs.{" "}
                            {Number(order.totalBs).toLocaleString("es-VE", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className={styles.authContainer}>
            <div className={styles.authHeader}>
              <h1 className={styles.authTitle}>
                {mode === "login"
                  ? "Iniciar Sesión"
                  : mode === "register"
                  ? "Crear Cuenta"
                  : mode === "forgot"
                  ? "Recuperar Contraseña"
                  : "Ingresa tu Código"}
              </h1>
              <p className={styles.authSubtitle}>
                {mode === "login"
                  ? "Accede a tu cuenta para ver tus pedidos y estados."
                  : mode === "register"
                  ? "Crea tu cuenta para recibir actualizaciones de tus compras."
                  : mode === "forgot"
                  ? "Te enviaremos un código de 6 dígitos a tu correo."
                  : `Revisa el código enviado a ${email}`}
              </p>
            </div>

            {(mode === "login" || mode === "register") && (
              <div className={styles.tabBar}>
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    clearAlerts();
                  }}
                  className={`${styles.tabBtn} ${mode === "login" ? styles.tabBtnActive : ""}`}
                >
                  Iniciar Sesión
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    clearAlerts();
                  }}
                  className={`${styles.tabBtn} ${mode === "register" ? styles.tabBtnActive : ""}`}
                >
                  Crear Cuenta
                </button>
              </div>
            )}

            {error && (
              <div className={styles.alertError} style={{ marginBottom: "14px" }}>
                {error}
              </div>
            )}
            {success && (
              <div className={styles.alertSuccess} style={{ marginBottom: "14px" }}>
                {success}
              </div>
            )}

            {mode === "login" && (
              <form onSubmit={handleLogin} className={styles.form}>
                <div className={styles.fieldGroup}>
                  <label className={styles.label}>Correo Electrónico</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tucorreo@ejemplo.com"
                    className={styles.input}
                  />
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.label}>Contraseña</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={styles.input}
                  />
                </div>
                <button type="submit" disabled={submitting} className={styles.submitBtn}>
                  {submitting ? "Ingresando..." : "Entrar"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("forgot");
                    clearAlerts();
                  }}
                  className={styles.linkBtn}
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </form>
            )}

            {mode === "register" && (
              <form onSubmit={handleRegister} className={styles.form}>
                <div className={styles.fieldGroup}>
                  <label className={styles.label}>Nombre Completo</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. María Pérez"
                    className={styles.input}
                  />
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.label}>Correo Electrónico</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tucorreo@ejemplo.com"
                    className={styles.input}
                  />
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.label}>Contraseña</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className={styles.input}
                  />
                </div>
                <button type="submit" disabled={submitting} className={styles.submitBtn}>
                  {submitting ? "Creando cuenta..." : "Crear Cuenta"}
                </button>
              </form>
            )}

            {mode === "forgot" && (
              <form onSubmit={handleForgotPassword} className={styles.form}>
                <div className={styles.fieldGroup}>
                  <label className={styles.label}>Correo Electrónico</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tucorreo@ejemplo.com"
                    className={styles.input}
                  />
                </div>
                <button type="submit" disabled={submitting} className={styles.submitBtn}>
                  {submitting ? "Enviando código..." : "Enviar Código"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    clearAlerts();
                  }}
                  className={styles.linkBtn}
                >
                  Volver a iniciar sesión
                </button>
              </form>
            )}

            {mode === "reset" && (
              <form onSubmit={handleResetPassword} className={styles.form}>
                <div className={styles.fieldGroup}>
                  <label className={styles.label}>Código de 6 dígitos</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={6}
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="000000"
                    className={`${styles.input} ${styles.codeInput}`}
                  />
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.label}>Nueva Contraseña</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className={styles.input}
                  />
                </div>
                <button type="submit" disabled={submitting} className={styles.submitBtn}>
                  {submitting ? "Actualizando..." : "Cambiar Contraseña"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("forgot");
                    clearAlerts();
                  }}
                  className={styles.linkBtn}
                >
                  Reenviar código
                </button>
              </form>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
