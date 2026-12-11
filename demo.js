"use strict";

const StayWatch = (() => {
  const HOUR = 3600000;
  const STORAGE_KEY = "staywatch-pitch-mvp.database.v1";
  const labels = {
    scheduled: "Scheduled",
    accepted: "Simulated accepted",
    failed: "Failed",
    confirmed: "Guest confirmed",
  };
  const defaults = {
    riverside: "Hi {guest}, welcome to {property}! Please collect your keys at reception. Ask for Alicia if you need help.",
    garden: "Hi {guest}, welcome to {property}! Please check in at the main lobby. Ask for Hana if you need help.",
  };
  const properties = {
    riverside: { name: "Riverside Suites", host: "Alicia Tan" },
    garden: { name: "Garden House", host: "Hana Lim" },
  };

  function seed(now = Date.now()) {
    const bookings = [
      { id: "isabella", guest: "Isabella", ota: "Booking.com", channel: "booking", property: "riverside", arrival: now + 4 * HOUR, status: "accepted", outcome: "accepted" },
      { id: "marcus", guest: "Marcus", ota: "Agoda via Booking.com", channel: "partner", property: "riverside", arrival: now + 6 * HOUR, status: "failed", outcome: "failed" },
      { id: "sofia", guest: "Sofia", ota: "Trip.com", channel: "partner", property: "garden", arrival: now + 30 * HOUR, status: "scheduled", outcome: "accepted", scheduledAt: now + 5 * 60000 },
    ];
    return { templates: { ...defaults }, bookings: bookings.map(booking => ({ ...booking, needsHelp: false })) };
  }

  function preview(database, booking) {
    const values = { guest: booking.guest, property: properties[booking.property].name };
    return database.templates[booking.property].replace(/\{(guest|property)\}/g, (_, key) => values[key]);
  }

  function send(database, booking) {
    if (booking.status === "confirmed") return;
    booking.lastMessage = preview(database, booking);
    booking.status = booking.outcome;
  }

  function runDue(database, now = Date.now()) {
    const due = database.bookings.filter(booking => booking.status === "scheduled" && booking.scheduledAt <= now);
    due.forEach(booking => send(database, booking));
    return due.length;
  }

  function hostAction(booking, action) {
    if (action === "confirm") {
      booking.status = "confirmed";
      booking.needsHelp = false;
      delete booking.followUp;
    }
    if (action === "help") booking.needsHelp = true;
  }

  function activeFollowUp(booking, now = Date.now()) {
    const channel = booking.followUp;
    return booking.status === "failed" && channel?.expiresAt > now ? channel : null;
  }

  function startFollowUp(booking, now = Date.now()) {
    if (booking.status !== "failed") return null;
    const existing = activeFollowUp(booking, now);
    if (existing) return existing;
    booking.followUp = { expiresAt: now + 24 * HOUR, messages: [] };
    return booking.followUp;
  }

  function followUpRoute(booking) {
    if (booking.channel === "booking") return "Booking.com guest messaging";
    return "Ask Booking.com Partner Support to relay the message";
  }

  function addFollowUpMessage(booking, role, text, now = Date.now()) {
    const channel = activeFollowUp(booking, now);
    const message = text.trim();
    if (!channel || !["host", "guest"].includes(role) || !message || message.length > 320) return false;
    channel.messages.push({ role, text: message });
    return true;
  }

  function closeFollowUp(booking) {
    delete booking.followUp;
  }

  function alertReason(booking, now = Date.now()) {
    const reasons = [];
    if (booking.needsHelp) reasons.push("The host flagged this guest for help.");
    if (booking.status === "failed") reasons.push(booking.channel === "partner"
      ? "Automated send failed. No direct guest messaging route for this partner booking."
      : "The simulated send failed.");
    if (booking.status === "accepted" && booking.arrival - now <= 2 * HOUR) {
      reasons.push("Arrival is soon or due, and the guest has yet to confirm.");
    }
    return reasons.join(" ");
  }

  function formatDate(timestamp, withDay = true) {
    return new Intl.DateTimeFormat("en-MY", {
      timeZone: "Asia/Kuala_Lumpur",
      ...(withDay ? { weekday: "short", day: "numeric", month: "short" } : {}),
      hour: "numeric", minute: "2-digit", hour12: true,
    }).format(timestamp);
  }

  return { STORAGE_KEY, labels, properties, seed, preview, send, runDue, hostAction, alertReason, formatDate, activeFollowUp, startFollowUp, addFollowUpMessage, closeFollowUp, followUpRoute };
})();
if (typeof module !== "undefined") module.exports = StayWatch;

