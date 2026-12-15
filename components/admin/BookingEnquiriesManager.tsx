"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Mail,
  Phone,
  CalendarDays,
  MapPin,
  Trash2,
  ChevronDown,
  Loader2,
  Inbox,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type BookingEnquiry = {
  id: string;
  contact_name: string;
  email: string;
  phone: string | null;
  event_type: string | null;
  event_date: string | null;
  location: string | null;
  message: string | null;
  status: string;
  created_at: string;
};

const statuses = ["new", "contacted", "confirmed", "completed", "cancelled"];

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function BookingEnquiriesManager() {
  const [items, setItems] = useState<BookingEnquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<BookingEnquiry | null>(null);
  const [savingId, setSavingId] = useState("");
  const [deletingId, setDeletingId] = useState("");

  const loadEnquiries = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const supabase = createClient();
      const { data, error: loadError } = await supabase
        .from("booking_enquiries")
        .select("id, contact_name, email, phone, event_type, event_date, location, message, status, created_at")
        .order("created_at", { ascending: false });

      if (loadError) throw loadError;
      setItems((data ?? []) as BookingEnquiry[]);
    } catch (err) {
      console.error("Booking enquiries loading failed:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load booking enquiries. Check your administrator access.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadEnquiries();
  }, [loadEnquiries]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchesStatus =
        statusFilter === "all" || item.status === statusFilter;
      const matchesQuery =
        !needle ||
        [
          item.contact_name,
          item.email,
          item.phone ?? "",
          item.event_type ?? "",
          item.location ?? "",
          item.message ?? "",
        ].some((value) => value.toLowerCase().includes(needle));
      return matchesStatus && matchesQuery;
    });
  }, [items, query, statusFilter]);

  async function updateStatus(item: BookingEnquiry, status: string) {
    setSavingId(item.id);
    setError("");
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from("booking_enquiries")
        .update({ status })
        .eq("id", item.id);
      if (updateError) throw updateError;

      setItems((current) =>
        current.map((row) => row.id === item.id ? { ...row, status } : row),
      );
      setSelected((current) =>
        current?.id === item.id ? { ...current, status } : current,
      );
    } catch (err) {
      console.error("Booking enquiry status update failed:", err);
      setError(err instanceof Error ? err.message : "Unable to update enquiry.");
    } finally {
      setSavingId("");
    }
  }

  async function deleteEnquiry(item: BookingEnquiry) {
    if (!window.confirm(`Delete the enquiry from ${item.contact_name}? This cannot be undone.`)) {
      return;
    }

    setDeletingId(item.id);
    setError("");
    try {
      const supabase = createClient();
      const { error: deleteError } = await supabase
        .from("booking_enquiries")
        .delete()
        .eq("id", item.id);
      if (deleteError) throw deleteError;

      setItems((current) => current.filter((row) => row.id !== item.id));
      setSelected((current) => current?.id === item.id ? null : current);
    } catch (err) {
      console.error("Booking enquiry deletion failed:", err);
      setError(err instanceof Error ? err.message : "Unable to delete enquiry.");
    } finally {
      setDeletingId("");
    }
  }

  const newCount = items.filter((item) => item.status === "new").length;

  return (
    <div className="admin-content booking-admin">
      <div className="admin-welcome">
        <div>
          <span className="eyebrow">BOOKINGS &amp; ENQUIRIES</span>
          <h1>Booking <em>Enquiries.</em></h1>
          <p>Review event requests, contact prospective clients and track each enquiry.</p>
        </div>
        <button
          type="button"
          className="primary-cta"
          onClick={() => void loadEnquiries(true)}
          disabled={refreshing}
        >
          {refreshing ? <Loader2 size={16} className="spin" /> : <RefreshCw size={16} />}
          Refresh
        </button>
      </div>

      <div className="admin-stats booking-summary">
        <div className="admin-stat"><Inbox size={19} /><span>Total enquiries</span><b>{items.length}</b><small>All submissions</small></div>
        <div className="admin-stat"><CalendarDays size={19} /><span>New enquiries</span><b>{newCount}</b><small>Awaiting first contact</small></div>
        <div className="admin-stat"><Mail size={19} /><span>Contacted</span><b>{items.filter((item) => item.status === "contacted").length}</b><small>Follow-up in progress</small></div>
        <div className="admin-stat"><CalendarDays size={19} /><span>Confirmed</span><b>{items.filter((item) => item.status === "confirmed").length}</b><small>Bookings confirmed</small></div>
      </div>

      {error && <p className="brand-feedback error" role="alert">{error}</p>}

      <div className="admin-table-tools booking-tools">
        <label>
          <Search size={16} />
          <input
            placeholder="Search name, email, phone or event"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="all">All statuses</option>
          {statuses.map((status) => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}
        </select>
        <span>{filtered.length} OF {items.length} ENQUIRIES</span>
      </div>

      {loading ? (
        <div className="admin-panel booking-empty"><Loader2 size={20} className="spin" /> Loading booking enquiries…</div>
      ) : filtered.length === 0 ? (
        <div className="admin-panel booking-empty">
          <Inbox size={28} />
          <b>{items.length ? "No matching enquiries" : "No booking enquiries yet"}</b>
          <span>{items.length ? "Try changing your search or status filter." : "New submissions from the Book the Famz form will appear here."}</span>
        </div>
      ) : (
        <div className="booking-list">
          {filtered.map((item) => (
            <article className={`admin-panel booking-card ${selected?.id === item.id ? "is-selected" : ""}`} key={item.id}>
              <button type="button" className="booking-card-main" onClick={() => setSelected(selected?.id === item.id ? null : item)}>
                <span className="booking-card-title">
                  <b>{item.contact_name}</b>
                  <small>{item.event_type || "Event type not specified"} · {formatDate(item.created_at)}</small>
                </span>
                <span className={`booking-status status-${item.status}`}>{item.status}</span>
                <ChevronDown size={18} className={selected?.id === item.id ? "booking-chevron open" : "booking-chevron"} />
              </button>

              {selected?.id === item.id && (
                <div className="booking-detail">
                  <div className="booking-detail-grid">
                    <p><Mail size={15} /><a href={`mailto:${item.email}`}>{item.email}</a></p>
                    {item.phone && <p><Phone size={15} /><a href={`tel:${item.phone}`}>{item.phone}</a></p>}
                    {item.event_date && <p><CalendarDays size={15} />{new Date(`${item.event_date}T00:00:00`).toLocaleDateString("en-NG", { dateStyle: "medium" })}</p>}
                    {item.location && <p><MapPin size={15} />{item.location}</p>}
                  </div>
                  <div className="booking-message">
                    <span className="eyebrow">EVENT DETAILS</span>
                    <p>{item.message || "No additional details supplied."}</p>
                  </div>
                  <div className="booking-actions">
                    <label>
                      <span>Enquiry status</span>
                      <select
                        value={item.status}
                        disabled={savingId === item.id}
                        onChange={(event) => void updateStatus(item, event.target.value)}
                      >
                        {statuses.map((status) => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}
                      </select>
                    </label>
                    <a className="booking-contact" href={`mailto:${item.email}?subject=${encodeURIComponent("Kimnation booking enquiry")}`}>Reply by email <Mail size={15} /></a>
                    <button type="button" className="booking-delete" disabled={deletingId === item.id} onClick={() => void deleteEnquiry(item)}>
                      {deletingId === item.id ? <Loader2 size={15} className="spin" /> : <Trash2 size={15} />}
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
