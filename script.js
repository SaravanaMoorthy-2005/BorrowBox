const CURRENT_USER = {
  name: "Saravana Moorthy",
  department: "Computer Science and Engineering",
  year: "3rd Year"
};

const seedItems = [
  {
    id: "item-1",
    name: "Scientific Calculator",
    category: "Academic",
    condition: "Good",
    location: "CSE Block",
    owner: "Arun",
    ownerIsCurrentUser: false,
    availableDays: 7,
    status: "Available"
  },
  {
    id: "item-2",
    name: "Python Programming Book",
    category: "Books",
    condition: "Good",
    location: "Library Block",
    owner: "Rahul",
    ownerIsCurrentUser: false,
    availableDays: 14,
    status: "Available"
  },
  {
    id: "item-3",
    name: "USB-C Charger",
    category: "Electronics",
    condition: "Used",
    location: "Hostel Block",
    owner: "Karthik",
    ownerIsCurrentUser: false,
    availableDays: 5,
    status: "Available"
  }
];

let items = getStored("borrowbox_items", []);
let requests = getStored("borrowbox_requests", []);
let borrowings = getStored("borrowbox_borrowings", []);
let currentCategory = "All";
let deferredInstallPrompt = null;

if (!items.length) {
  items = seedItems;
  saveData();
}

function getStored(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    return fallback;
  }
}

function saveData() {
  localStorage.setItem("borrowbox_items", JSON.stringify(items));
  localStorage.setItem("borrowbox_requests", JSON.stringify(requests));
  localStorage.setItem("borrowbox_borrowings", JSON.stringify(borrowings));
  localStorage.setItem("borrowbox_user", JSON.stringify(CURRENT_USER));
}

function showMessage(message, error = false) {
  const box = document.getElementById("message");
  box.textContent = message;
  box.classList.remove("hidden", "error");
  if (error) box.classList.add("error");

  clearTimeout(showMessage.timer);
  showMessage.timer = setTimeout(() => {
    box.classList.add("hidden");
  }, 3000);
}

function navigate(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle("active", page.id === pageId);
  });

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.classList.toggle("active", button.dataset.page === pageId);
  });

  if (pageId === "home") renderItems();
  if (pageId === "borrowings") renderBorrowings();
  if (pageId === "requests") renderRequests();
  if (pageId === "profile") renderProfile();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-btn").forEach(button => {
  button.addEventListener("click", () => navigate(button.dataset.page));
});

document.querySelectorAll(".category-btn").forEach(button => {
  button.addEventListener("click", () => {
    currentCategory = button.dataset.category;
    document.querySelectorAll(".category-btn").forEach(btn => {
      btn.classList.toggle("active", btn === button);
    });
    renderItems();
  });
});

document.getElementById("searchInput").addEventListener("input", renderItems);

function renderItems() {
  const list = document.getElementById("itemsList");
  const search = document.getElementById("searchInput").value.trim().toLowerCase();

  const filtered = items.filter(item => {
    const categoryMatch = currentCategory === "All" || item.category === currentCategory;
    const searchMatch =
      item.name.toLowerCase().includes(search) ||
      item.category.toLowerCase().includes(search) ||
      item.location.toLowerCase().includes(search) ||
      item.owner.toLowerCase().includes(search);

    return categoryMatch && searchMatch;
  });

  if (!filtered.length) {
    list.innerHTML = '<p class="empty">No items found.</p>';
    return;
  }

  list.innerHTML = filtered.map(item => `
    <article class="item-card">
      <h3>${escapeHtml(item.name)}</h3>
      <p>Category: ${escapeHtml(item.category)}</p>
      <p>Condition: ${escapeHtml(item.condition)}</p>
      <p>Location: ${escapeHtml(item.location)}</p>
      <p>Owner: ${escapeHtml(item.owner)}</p>
      <span class="status">${escapeHtml(item.status)}</span>
      <br>
      <button class="secondary-btn view-item" data-id="${item.id}">View</button>
    </article>
  `).join("");

  document.querySelectorAll(".view-item").forEach(button => {
    button.addEventListener("click", () => openItem(button.dataset.id));
  });
}

function openItem(id) {
  const item = items.find(value => value.id === id);
  if (!item) return;

  const canRequest = item.status === "Available" && item.owner !== CURRENT_USER.name;

  document.getElementById("modalContent").innerHTML = `
    <h2>${escapeHtml(item.name)}</h2>
    <p><strong>Category:</strong> ${escapeHtml(item.category)}</p>
    <p><strong>Condition:</strong> ${escapeHtml(item.condition)}</p>
    <p><strong>Owner:</strong> ${escapeHtml(item.owner)}</p>
    <p><strong>Location:</strong> ${escapeHtml(item.location)}</p>
    <p><strong>Available duration:</strong> ${escapeHtml(String(item.availableDays))} days</p>
    <p><strong>Status:</strong> ${escapeHtml(item.status)}</p>
    ${canRequest
      ? `<button class="primary-btn" id="requestBorrowBtn">Request to Borrow</button>`
      : `<p class="empty">${item.owner === CURRENT_USER.name ? "This is your item." : "This item is not currently available."}</p>`
    }
  `;

  document.getElementById("modal").classList.remove("hidden");
  document.getElementById("modal").setAttribute("aria-hidden", "false");

  const requestButton = document.getElementById("requestBorrowBtn");
  if (requestButton) {
    requestButton.addEventListener("click", () => requestBorrow(id));
  }
}

function requestBorrow(itemId) {
  const item = items.find(value => value.id === itemId);
  if (!item || item.status !== "Available") return;

  const existing = requests.find(request =>
    request.itemId === itemId &&
    request.borrower === CURRENT_USER.name &&
    request.status === "Pending"
  );

  if (existing) {
    showMessage("You already requested this item.", true);
    closeModal();
    return;
  }

  requests.push({
    id: "request-" + Date.now(),
    itemId,
    itemName: item.name,
    owner: item.owner,
    borrower: CURRENT_USER.name,
    duration: item.availableDays,
    status: "Pending",
    requestedAt: new Date().toISOString()
  });

  item.status = "Requested";
  saveData();
  closeModal();
  renderItems();
  showMessage("Borrow request sent successfully.");
}

function renderBorrowings() {
  const list = document.getElementById("borrowingsList");
  const mine = borrowings.filter(record => record.borrower === CURRENT_USER.name);

  if (!mine.length) {
    list.innerHTML = '<p class="empty">You have no borrowing records.</p>';
    return;
  }

  list.innerHTML = mine.map(record => `
    <div class="list-row">
      <h3>${escapeHtml(record.itemName)}</h3>
      <p>Owner: ${escapeHtml(record.owner)}</p>
      <p>Borrow date: ${formatDate(record.borrowDate)}</p>
      <p>Due date: ${formatDate(record.dueDate)}</p>
      <p>Status: ${escapeHtml(record.status)}</p>
      ${record.status === "Borrowed"
        ? `<div class="row-actions">
             <button class="secondary-btn return-item" data-id="${record.id}">Mark as Returned</button>
           </div>`
        : ""
      }
    </div>
  `).join("");

  document.querySelectorAll(".return-item").forEach(button => {
    button.addEventListener("click", () => returnItem(button.dataset.id));
  });
}

function returnItem(recordId) {
  const record = borrowings.find(value => value.id === recordId);
  if (!record || record.status !== "Borrowed") return;

  record.status = "Returned";
  record.returnedDate = new Date().toISOString();

  const item = items.find(value => value.id === record.itemId);
  if (item) item.status = "Available";

  saveData();
  renderBorrowings();
  renderProfile();
  showMessage("Item marked as returned.");
}

function renderRequests() {
  const list = document.getElementById("requestsList");
  const mine = requests.filter(request => request.owner === CURRENT_USER.name);

  if (!mine.length) {
    list.innerHTML = '<p class="empty">No requests received yet.</p>';
    return;
  }

  list.innerHTML = mine.map(request => `
    <div class="list-row">
      <h3>${escapeHtml(request.itemName)}</h3>
      <p>Borrower: ${escapeHtml(request.borrower)}</p>
      <p>Requested duration: ${escapeHtml(String(request.duration))} days</p>
      <p>Status: ${escapeHtml(request.status)}</p>
      ${request.status === "Pending"
        ? `<div class="row-actions">
             <button class="primary-btn accept-request" data-id="${request.id}">Accept</button>
             <button class="danger-btn reject-request" data-id="${request.id}">Reject</button>
           </div>`
        : ""
      }
    </div>
  `).join("");

  document.querySelectorAll(".accept-request").forEach(button => {
    button.addEventListener("click", () => acceptRequest(button.dataset.id));
  });

  document.querySelectorAll(".reject-request").forEach(button => {
    button.addEventListener("click", () => rejectRequest(button.dataset.id));
  });
}

function acceptRequest(requestId) {
  const request = requests.find(value => value.id === requestId);
  if (!request || request.status !== "Pending") return;

  request.status = "Accepted";

  const item = items.find(value => value.id === request.itemId);
  if (item) item.status = "Borrowed";

  const borrowDate = new Date();
  const dueDate = new Date(borrowDate);
  dueDate.setDate(dueDate.getDate() + Number(request.duration || 1));

  borrowings.push({
    id: "borrow-" + Date.now(),
    itemId: request.itemId,
    itemName: request.itemName,
    owner: CURRENT_USER.name,
    borrower: request.borrower,
    borrowDate: borrowDate.toISOString(),
    dueDate: dueDate.toISOString(),
    status: "Borrowed"
  });

  saveData();
  renderRequests();
  renderItems();
  showMessage("Request accepted.");
}

function rejectRequest(requestId) {
  const request = requests.find(value => value.id === requestId);
  if (!request || request.status !== "Pending") return;

  request.status = "Rejected";

  const item = items.find(value => value.id === request.itemId);
  if (item) item.status = "Available";

  saveData();
  renderRequests();
  renderItems();
  showMessage("Request rejected.");
}

document.getElementById("addItemForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = document.getElementById("itemName").value.trim();
  const category = document.getElementById("itemCategory").value;
  const condition = document.getElementById("itemCondition").value;
  const location = document.getElementById("itemLocation").value.trim();
  const availableDays = Number(document.getElementById("availableDays").value);

  if (!name || !category || !condition || !location || !availableDays || availableDays < 1) {
    showMessage("Please fill all fields correctly.", true);
    return;
  }

  items.push({
    id: "item-" + Date.now(),
    name,
    category,
    condition,
    location,
    owner: CURRENT_USER.name,
    ownerIsCurrentUser: true,
    availableDays,
    status: "Available"
  });

  saveData();
  event.target.reset();
  showMessage("Item added successfully.");
  navigate("home");
});

function renderProfile() {
  document.getElementById("profileName").textContent = CURRENT_USER.name;
  document.getElementById("profileDepartment").textContent = CURRENT_USER.department;
  document.getElementById("profileYear").textContent = CURRENT_USER.year;

  document.getElementById("itemsListedStat").textContent =
    items.filter(item => item.owner === CURRENT_USER.name).length;

  document.getElementById("itemsBorrowedStat").textContent =
    borrowings.filter(record => record.borrower === CURRENT_USER.name).length;

  document.getElementById("itemsReturnedStat").textContent =
    borrowings.filter(record =>
      record.borrower === CURRENT_USER.name && record.status === "Returned"
    ).length;
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function closeModal() {
  document.getElementById("modal").classList.add("hidden");
  document.getElementById("modal").setAttribute("aria-hidden", "true");
}

document.getElementById("closeModal").addEventListener("click", closeModal);

document.getElementById("modal").addEventListener("click", event => {
  if (event.target.id === "modal") closeModal();
});

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  document.getElementById("installBtn").classList.remove("hidden");
});

document.getElementById("installBtn").addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;

  deferredInstallPrompt.prompt();
  const result = await deferredInstallPrompt.userChoice;

  if (result.outcome === "accepted") {
    document.getElementById("installBtn").classList.add("hidden");
  }

  deferredInstallPrompt = null;
});

window.addEventListener("appinstalled", () => {
  document.getElementById("installBtn").classList.add("hidden");
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .catch(error => console.error("Service worker registration failed:", error));
  });
}

renderItems();
renderProfile();
