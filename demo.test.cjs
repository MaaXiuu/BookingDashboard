"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const demo = require("./demo.js");
const now = Date.UTC(2026, 11, 1, 16, 25);

test("seed and reset start with three ordered fictional scenarios and clean templates", () => {
  const first = demo.seed(now);
  assert.deepEqual(first.bookings.map(booking => booking.status), ["accepted", "failed", "scheduled"]);
  assert.deepEqual(first.bookings.map(booking => booking.channel), ["booking", "partner", "partner"]);
  assert.ok(first.bookings.every(booking => booking.arrival > now));
  first.templates.riverside = "Edited";
  first.bookings[0].needsHelp = true;
  assert.equal(demo.seed(now).bookings[0].needsHelp, false);
  assert.match(demo.seed(now).templates.riverside, /reception/);
});

test("Malaysia arrival formatting crosses midnight independent of host time", () => {
  const local = demo.formatDate(now);
  assert.match(local, /2 Dec|Dec 2/i);
  assert.match(local, /12:25\s*am/i);
});

test("scheduled simulation runs once using the current property template", () => {
  const database = demo.seed(now);
  const booking = database.bookings[2];
  database.templates.garden = "Welcome {guest} to {property}!";
  assert.equal(demo.runDue(database, booking.scheduledAt - 1), 0);
  assert.equal(demo.runDue(database, booking.scheduledAt), 1);
  assert.equal(demo.runDue(database, booking.scheduledAt + 100), 0);
  assert.equal(booking.status, "accepted");
  assert.equal(booking.lastMessage, "Welcome Sofia to Garden House!");
});

test("manual outcome stays separate from host confirmation and follow-up", () => {
  const database = demo.seed(now);
  const [accepted, failed, pending] = database.bookings;
  assert.equal(demo.alertReason(accepted, now), "");
  assert.match(demo.alertReason(accepted, accepted.arrival - 3600000), /yet to confirm/);
  demo.send(database, failed);
  assert.equal(failed.status, "failed");
  assert.match(demo.alertReason(failed, now), /failed/);
  assert.match(demo.alertReason(failed, now), /guest messaging route/);
  assert.match(demo.followUpRoute(failed), /Partner Support/);
  demo.hostAction(failed, "help");
  assert.match(demo.alertReason(failed, now), /flagged.*failed/);
  demo.hostAction(failed, "confirm");
  demo.send(database, failed);
  assert.equal(failed.status, "confirmed");
  assert.equal(demo.alertReason(failed, now), "");
  demo.send(database, pending);
  assert.equal(pending.status, "accepted");
  assert.equal(demo.runDue(database, pending.scheduledAt), 0);
});

test("failed bookings can exchange simulated replies until close or expiry", () => {
  const [accepted, failed] = demo.seed(now).bookings;
  assert.equal(demo.startFollowUp(accepted, now), null);
  const channel = demo.startFollowUp(failed, now);
  assert.equal(demo.startFollowUp(failed, now + 100), channel);
  assert.equal(channel.expiresAt, now + 24 * 3600000);
  assert.equal(demo.addFollowUpMessage(failed, "host", "  Do you need directions?  ", now), true);
  assert.equal(demo.addFollowUpMessage(failed, "guest", "Yes, please.", now), true);
  assert.deepEqual(channel.messages, [
    { role: "host", text: "Do you need directions?" },
    { role: "guest", text: "Yes, please." },
  ]);
  assert.equal(demo.addFollowUpMessage(failed, "guest", "x".repeat(321), now), false);
  assert.equal(demo.addFollowUpMessage(failed, "guest", "Can you help?", channel.expiresAt), false);
  assert.deepEqual(demo.startFollowUp(failed, channel.expiresAt).messages, []);
  demo.closeFollowUp(failed);
  assert.equal(demo.activeFollowUp(failed, now), null);
  demo.startFollowUp(failed, now);
  demo.hostAction(failed, "confirm");
  assert.equal(failed.followUp, undefined);
  assert.equal(demo.startFollowUp(failed, now), null);
});
