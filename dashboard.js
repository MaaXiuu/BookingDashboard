"use strict";

const { STORAGE_KEY, labels, properties, seed, preview, send, runDue, hostAction, alertReason, formatDate, activeFollowUp, startFollowUp, addFollowUpMessage, closeFollowUp, followUpRoute } = StayWatch;
const find = selector => document.querySelector(selector);
const feedback = find("#feedback");
const propertyField = find("#property");
const templateField = find("#template");
let storageAvailable = true;
let database = load();
let alertSignature;
let followUpId;
const channelDialog = find("#follow-up-dialog");
const channelRole = find("#channel-role");
const channelInput = find("#channel-message");

function load() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {
    storageAvailable = false;
  }
  return seed();
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(database));
  } catch {
    storageAvailable = false;
  }
}

function announce(message = "") {
  feedback.textContent = [message, storageAvailable ? "" : "Browser storage is unavailable. Changes last until this tab closes."].filter(Boolean).join(" ");
}

function render() {
  const active = document.activeElement;
  const focusCard = active?.closest("[data-booking]")?.dataset.booking;
  const focusAction = active?.dataset.action;
  const expanded = new Set([...find("#bookings").querySelectorAll("details[open]")].map(details => details.closest("[data-booking]").dataset.booking));
  const ordered = [...database.bookings].sort((a, b) => a.arrival - b.arrival);
  const cards = ordered.map(booking => {
    const card = find("#booking-card").content.firstElementChild.cloneNode(true);
    const field = selector => card.querySelector(selector);
    const property = properties[booking.property];
    card.dataset.booking = booking.id;
    field(".avatar").textContent = booking.guest.slice(0, 1);
    field("h3").textContent = booking.guest;
    field(".guest p").textContent = `${booking.ota} · ${property.name}`;
    field(".arrival").textContent = `${formatDate(booking.arrival)} MYT`;
    field(".host").textContent = property.host;
    field(".state").textContent = labels[booking.status];
    field(".state").classList.add(booking.status);
    if (booking.channel === "partner") {
      const label = document.createElement("p");
      label.className = "channel-label";
      label.textContent = "Partner booking · guest messaging may be unavailable";
      field(".guest").append(label);
    }
    field(".message").textContent = booking.lastMessage ?? preview(database, booking);
    if (booking.status === "scheduled") {
      const note = document.createElement("p");
      note.className = "form-help";
      note.textContent = `Auto-simulation scheduled for ${formatDate(booking.scheduledAt, false)} MYT`;
      field("details").before(note);
    }
    field("details").open = expanded.has(booking.id);
    field("summary").dataset.action = "preview";
    field("summary").textContent = booking.lastMessage ? "Last simulated instruction" : "Message preview";
    for (const action of ["send", "confirm", "help"]) {
      const button = field("." + action);
      button.dataset.action = action;
      if (action === "help" && booking.status === "failed") button.textContent = "Follow up";
      button.setAttribute("aria-label", `${button.textContent} for ${booking.guest}`);
      if (action === "send" && booking.status === "confirmed") button.disabled = true;
      button.onclick = () => {
        if (action === "send") {
          send(database, booking);
          update(booking.status === "failed"
            ? `${booking.guest}’s simulated send failed. Follow up in Needs attention.`
            : `${booking.guest}’s demo instruction was accepted by the simulator. Guest confirmation is still pending.`);
        } else {
          hostAction(booking, action);
          update(action === "confirm" ? `Guest confirmation recorded for ${booking.guest}.` : `${booking.guest} was flagged for host follow-up.`);
          if (action === "help" && booking.status === "failed") openFollowUp(booking);
        }
      };
    }
    return card;
  });
  find("#bookings").replaceChildren(...cards);
  find("#total").textContent = ordered.length;
  if (focusCard && focusAction) {
    const replacement = find(`[data-booking="${focusCard}"] [data-action="${focusAction}"]`);
    replacement?.focus({ preventScroll: true });
  }
  renderAlerts(ordered);
}

function renderAlerts(bookings = database.bookings) {
  const signature = JSON.stringify(bookings.map(booking => [booking.id, alertReason(booking), Boolean(activeFollowUp(booking))]));
  if (signature === alertSignature) return;
  alertSignature = signature;
  const alerts = bookings.flatMap(booking => {
    const reason = alertReason(booking);
    if (!reason) return [];
    const alert = document.createElement("div");
    alert.className = "alert";
    const icon = document.createElement("span");
    icon.className = "alert-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "!";
    const content = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = booking.guest;
    const copy = document.createElement("p");
    copy.textContent = reason;
    content.append(title, copy);
    if (booking.status === "failed") {
      const route = document.createElement("p");
      route.className = "route-note";
      route.textContent = "Next step: " + followUpRoute(booking) + ".";
      content.append(route);
      const button = document.createElement("button");
      button.className = "button follow-up";
      button.type = "button";
      button.dataset.followUp = booking.id;
      button.textContent = activeFollowUp(booking) ? "Open demo preview" : "Preview demo follow-up";
      button.setAttribute("aria-label", button.textContent + " for " + booking.guest);
      button.onclick = () => openFollowUp(database.bookings.find(current => current.id === booking.id));
      content.append(button);
    }
    alert.append(icon, content);
    return [alert];
  });
  find("#alert-count").textContent = alerts.length;
  if (alerts.length === 0) {
    const clear = document.createElement("p");
    clear.className = "clear";
    clear.textContent = "No guests need follow-up.";
    alerts.push(clear);
  }
  find("#alerts").replaceChildren(...alerts);
}

function selectedFollowUp() {
  return database.bookings.find(booking => booking.id === followUpId);
}

function showConversation(booking, channel) {
  find("#follow-up-title").textContent = "Follow-up preview with " + booking.guest;
  find("#channel-notice").textContent = "Simulation only. No guest is contacted. For this partner booking, " + followUpRoute(booking) + ".";
  find("#channel-expiry").textContent = "Expires " + formatDate(channel.expiresAt) + " MYT";
  const log = find("#channel-messages");
  const messages = channel.messages.map(message => {
    const bubble = document.createElement("div");
    bubble.className = "channel-message " + message.role;
    const author = document.createElement("strong");
    author.textContent = message.role === "host" ? "Host" : booking.guest + " (demo guest)";
    const body = document.createElement("p");
    body.textContent = message.text;
    bubble.append(author, body);
    return bubble;
  });
  if (!messages.length) {
    const empty = document.createElement("p");
    empty.className = "clear";
    empty.textContent = "No messages yet.";
    messages.push(empty);
  }
  log.replaceChildren(...messages);
  log.scrollTop = log.scrollHeight;
}

function openFollowUp(booking) {
  const channel = startFollowUp(booking);
  if (!channel) return;
  followUpId = booking.id;
  channelRole.value = "host";
  channelInput.value = "";
  save();
  showConversation(booking, channel);
  renderAlerts();
  channelDialog.showModal();
}

find("#close-view").onclick = () => channelDialog.close();
channelDialog.addEventListener("close", () => {
  find('[data-follow-up="' + followUpId + '"]')?.focus({ preventScroll: true });
  followUpId = undefined;
});
find("#end-channel").onclick = () => {
  const booking = selectedFollowUp();
  if (!booking) return;
  closeFollowUp(booking);
  channelDialog.close();
  update("Demo follow-up ended for " + booking.guest + ".");
};
find("#follow-up-form").onsubmit = event => {
  event.preventDefault();
  const booking = selectedFollowUp();
  const channel = booking && activeFollowUp(booking);
  if (!channel) {
    channelDialog.close();
    update("This follow-up channel has closed.");
    return;
  }
  if (!addFollowUpMessage(booking, channelRole.value, channelInput.value)) return;
  channelInput.value = "";
  save();
  showConversation(booking, channel);
  channelInput.focus();
};

channelRole.onchange = () => {
  const guestMode = channelRole.value === "guest";
  find("#channel-role-help").textContent = guestMode
    ? "Demo guest view is fictional and only simulates a possible reply."
    : "For this booking, use the host follow-up route shown above to contact the real guest.";
};

function update(message) {
  save();
  render();
  announce(message);
}

function fillTemplate() {
  templateField.value = database.templates[propertyField.value];
  templateField.setCustomValidity("");
}

for (const [id, property] of Object.entries(properties)) {
  propertyField.add(new Option(property.name, id));
}
propertyField.onchange = fillTemplate;
templateField.oninput = () => templateField.setCustomValidity("");
find("#template-form").onsubmit = event => {
  event.preventDefault();
  const template = templateField.value.trim();
  if (!template) {
    templateField.setCustomValidity("Enter a short message.");
    templateField.reportValidity();
    return;
  }
  database.templates[propertyField.value] = template;
  templateField.value = template;
  update(`Template saved for ${properties[propertyField.value].name}.`);
};
find("#reset").onclick = () => {
  database = seed();
  propertyField.selectedIndex = 0;
  fillTemplate();
  find("#bookings").replaceChildren();
  update("Demo reset to three fictional bookings and the original templates.");
};

function tick() {
  const expired = database.bookings.filter(booking => booking.followUp && !activeFollowUp(booking));
  expired.forEach(closeFollowUp);
  if (expired.length) save();
  if (channelDialog.open && expired.some(booking => booking.id === followUpId)) {
    channelDialog.close();
    announce("The demo follow-up channel expired.");
  }
  const sent = runDue(database);
  if (sent) update("A scheduled demo instruction was processed by the simulator.");
  else renderAlerts();
}
window.addEventListener("storage", event => {
  if (event.key === STORAGE_KEY) {
    database = load();
    const booking = selectedFollowUp();
    if (channelDialog.open) {
      const channel = booking && activeFollowUp(booking);
      if (channel) showConversation(booking, channel);
      else channelDialog.close();
    }
    fillTemplate();
    render();
  }
});
fillTemplate();
save();
render();
announce();
tick();
setInterval(tick, 5000);



