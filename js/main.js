
const $ = (id) => document.getElementById(id);

const form = $("contactForm");
const fields = {
  name: $("fullName"),
  phone: $("phoneNumber"),
  email: $("emailAddress"),
  address: $("address"),
  group: $("group"),
  notes: $("notes"),
};

const photoInput = $("photoInput");
const photoPreview = document.querySelector(".contact-photo-preview");
const modalElement = $("addContactModal");
const modal = bootstrap.Modal.getOrCreateInstance(modalElement);

const STORAGE_KEY = "contactHubContacts";
var contacts = loadContacts();
var editingId = null;
var currentPhoto = "";

function loadContacts() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveContacts(newList) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newList));
    contacts = newList;
    render();
    return true;
  } catch {
    Swal.fire("Storage error", "Could not save. Try a smaller photo.", "error");
    return false;
  }
}

function toEnglishDigits(text) {
  return text.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
}

function cleanPhone(phone) {
  return toEnglishDigits(phone).replace(/[\s-]/g, "").replace(/^(\+20|0020)/, "0");
}

function escapeHTML(text) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(text).replace(/[&<>"']/g, (c) => map[c]);
}

function getInitials(name) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

const COLORS = ["#6366f1", "#3b82f6", "#f97316", "#ef4444", "#ec4899", "#10b981"];

function getColor(name) {
  const sum = [...name].reduce((total, c) => total + c.charCodeAt(0), 0);
  return COLORS[sum % COLORS.length];
}

function avatarContent(contact) {
  return contact.photo
    ? `<img src="${escapeHTML(contact.photo)}" alt="">`
    : escapeHTML(getInitials(contact.name));
}

function render() {
  const favorites = contacts.filter((c) => c.favorite);
  const emergencies = contacts.filter((c) => c.emergency);

  $("totalContacts").textContent = contacts.length;
  $("favoritesCount").textContent = favorites.length;
  $("emergencyCount").textContent = emergencies.length;
  $("contactsCount").textContent = contacts.length;

  renderContacts();
  renderSidebar($("favoritesList"), favorites, "favorites-call", "No favorites yet");
  renderSidebar($("emergencyList"), emergencies, "emergency-call", "No emergency contacts");
}

function getSearchResults() {
  const term = toEnglishDigits($("searchInput").value.trim().toLowerCase());
  if (!term) return contacts;
  const phoneTerm = cleanPhone(term);

  return contacts.filter(
    (c) =>
      c.name.toLowerCase().includes(term) ||
      c.email.toLowerCase().includes(term) ||
      (phoneTerm && c.phone.includes(phoneTerm))
  );
}

function renderContacts() {
  const list = getSearchResults();

  if (list.length === 0) {
    $("rowData").innerHTML = `<p class="empty-state">No contacts found</p>`;
    return;
  }

  $("rowData").innerHTML = list.map(contactCard).join("");
}

function contactCard(c) {
  const name = escapeHTML(c.name);
  const phone = escapeHTML(c.phone);
  const email = escapeHTML(c.email);
  const group = escapeHTML(c.group);

  return `
  <div class="col-md-6">
    <div class="contact-card h-100" data-id="${escapeHTML(c.id)}">
      <div class="contact-header">
        <div class="contact-avatar ${c.favorite ? "favorite" : ""} ${c.emergency ? "emergency" : ""}"
             style="background: ${getColor(c.name)}">${avatarContent(c)}</div>
        <div class="contact-info"><h4>${name}</h4></div>
      </div>

      <div class="contact-details">
        <div class="contact-detail phone"><i class="fas fa-phone"></i><span>${phone}</span></div>
        ${email ? `<div class="contact-detail email"><i class="fas fa-envelope"></i><span>${email}</span></div>` : ""}
        ${c.address ? `<div class="contact-detail address"><i class="fas fa-map-marker-alt"></i><span>${escapeHTML(c.address)}</span></div>` : ""}
      </div>

      <div class="contact-tags">
        ${group ? `<span class="tag ${group}">${group[0].toUpperCase() + group.slice(1)}</span>` : ""}
        ${c.emergency ? `<span class="tag emergency"><i class="fas fa-heartbeat"></i> Emergency</span>` : ""}
      </div>

      <div class="contact-actions">
        <a class="contact-action call" href="tel:${phone}" title="Call"><i class="fas fa-phone"></i></a>
        ${email ? `<a class="contact-action email" href="mailto:${email}" title="Email"><i class="fas fa-envelope"></i></a>` : ""}
        <button type="button" class="contact-action favorite ${c.favorite ? "active" : ""}" data-action="favorite" title="Favorite">
          <i class="${c.favorite ? "fas" : "far"} fa-star"></i>
        </button>
        <button type="button" class="contact-action emergency ${c.emergency ? "active" : ""}" data-action="emergency" title="Emergency">
          <i class="${c.emergency ? "fas" : "far"} fa-heart"></i>
        </button>
        <button type="button" class="contact-action" data-action="edit" title="Edit"><i class="fas fa-edit"></i></button>
        <button type="button" class="contact-action delete" data-action="delete" title="Delete"><i class="fas fa-trash"></i></button>
      </div>
    </div>
  </div>`;
}

function renderSidebar(container, list, buttonClass, emptyText) {
  if (list.length === 0) {
    container.innerHTML = `<p class="empty-state">${emptyText}</p>`;
    return;
  }

  container.innerHTML = list
    .map(
      (c) => `
      <div class="sidebar-contact-card">
        <div class="sidebar-contact-avatar" style="background: ${getColor(c.name)}">${avatarContent(c)}</div>
        <div class="sidebar-contact-info">
          <h5>${escapeHTML(c.name)}</h5>
          <p>${escapeHTML(c.phone)}</p>
        </div>
        <a class="sidebar-call-btn ${buttonClass}" href="tel:${escapeHTML(c.phone)}" title="Call">
          <i class="fas fa-phone"></i>
        </a>
      </div>`
    )
    .join("");
}

const rules = {
  name: (v) =>
    /^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,49}$/u.test(v)
      ? ""
      : "Name must be 2-50 letters (no numbers or symbols).",

  phone: (v) => {
    const phone = cleanPhone(v);
    if (!/^01[0125]\d{8}$/.test(phone)) {
      return "Enter a valid Egyptian mobile number, e.g. 01012345678.";
    }
    const duplicate = contacts.find((c) => c.phone === phone && c.id !== editingId);
    return duplicate ? `This number already belongs to ${duplicate.name}.` : "";
  },

  email: (v) =>
    v === "" || /^[\w.+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(v)
      ? ""
      : "Enter a valid email, e.g. name@example.com.",
};

function validateField(key) {
  const input = fields[key];
  const message = rules[key](input.value.trim());
  input.classList.toggle("is-invalid", message !== "");
  input.nextElementSibling.textContent = message;
  return message === "";
}

Object.keys(rules).forEach((key) => {
  fields[key].addEventListener("input", () => validateField(key));
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const results = Object.keys(rules).map(validateField);
  if (results.includes(false)) {
    form.querySelector(".is-invalid").focus();
    return;
  }

  const contact = {
    id: editingId || Date.now().toString(),
    name: fields.name.value.trim(),
    phone: cleanPhone(fields.phone.value.trim()),
    email: fields.email.value.trim(),
    address: fields.address.value.trim(),
    group: fields.group.value,
    notes: fields.notes.value.trim(),
    favorite: $("isFavorite").checked,
    emergency: $("isEmergency").checked,
    photo: currentPhoto,
  };

  const isEdit = editingId !== null;
  const newList = isEdit
    ? contacts.map((c) => (c.id === editingId ? contact : c))
    : [...contacts, contact];

  if (!saveContacts(newList)) return;

  modal.hide();
  Swal.fire({
    icon: "success",
    title: isEdit ? "Updated!" : "Added!",
    text: `${contact.name} has been ${isEdit ? "updated" : "added"} successfully.`,
    timer: 2000,
    showConfirmButton: false,
  });
});

function setPhoto(photo) {
  currentPhoto = photo;
  photoPreview.innerHTML = photo
    ? `<img src="${escapeHTML(photo)}" alt="Contact photo">`
    : `<i class="fas fa-user"></i>`;
}

photoInput.addEventListener("change", () => {
  const file = photoInput.files[0];
  if (!file) return;

  const image = new Image();
  image.onload = () => {
    const size = 200;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const side = Math.min(image.width, image.height);
    canvas
      .getContext("2d")
      .drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, size, size);
    setPhoto(canvas.toDataURL("image/jpeg", 0.8));
    URL.revokeObjectURL(image.src);
  };
  image.onerror = () => Swal.fire("Invalid file", "Please choose an image.", "error");
  image.src = URL.createObjectURL(file);
});

function setMode(isEdit) {
  $("addContactModalLabel").textContent = isEdit ? "Edit Contact" : "Add New Contact";
  $("saveContactBtn").classList.toggle("d-none", isEdit);
  $("updateContactBtn").classList.toggle("d-none", !isEdit);
}

function openEdit(contact) {
  editingId = contact.id;
  Object.keys(fields).forEach((key) => (fields[key].value = contact[key]));
  $("isFavorite").checked = contact.favorite;
  $("isEmergency").checked = contact.emergency;
  setPhoto(contact.photo);
  setMode(true);
  modal.show();
}

modalElement.addEventListener("hidden.bs.modal", () => {
  form.reset();
  editingId = null;
  setPhoto("");
  setMode(false);
  form.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
});

async function deleteContact(contact) {
  const result = await Swal.fire({
    title: "Delete contact?",
    text: `Are you sure you want to delete ${contact.name}?`,
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#ef4444",
    confirmButtonText: "Delete",
  });

  if (!result.isConfirmed) return;

  if (saveContacts(contacts.filter((c) => c.id !== contact.id))) {
    Swal.fire({ icon: "success", title: "Deleted!", timer: 1500, showConfirmButton: false });
  }
}

$("rowData").addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const id = button.closest(".contact-card").dataset.id;
  const contact = contacts.find((c) => c.id === id);
  const action = button.dataset.action;

  if (action === "edit") openEdit(contact);
  else if (action === "delete") deleteContact(contact);
  else {
    saveContacts(contacts.map((c) => (c.id === id ? { ...c, [action]: !c[action] } : c)));
  }
});

$("searchInput").addEventListener("input", renderContacts);

render();
