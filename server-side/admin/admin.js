const statusMessage = document.querySelector("#admin-status");
const loginPanel = document.querySelector("#login-panel");
const dashboard = document.querySelector("#dashboard");
const loginForm = document.querySelector("#login-form");
const logoutButton = document.querySelector("#logout-button");
let csrfToken = "";

const setStatus = (message, isError = false) => {
  statusMessage.textContent = message;
  statusMessage.dataset.error = String(isError);
};

const apiRequest = async (url, options = {}) => {
  const headers = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.method && options.method !== "GET" && url !== "/api/admin/login") {
    headers["X-CSRF-Token"] = csrfToken;
  }
  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "same-origin"
  });
  const result = response.status === 204 ? null : await response.json();
  if (!response.ok) {
    throw new Error(result && result.error ? result.error : "The request could not be completed.");
  }
  return result;
};

const collections = {
  products: {
    form: document.querySelector("#products-form"),
    list: document.querySelector("#products-list"),
    title(item) { return item.name; },
    details(item) { return `₹${item.price} · ${item.category}${item.featured ? " · Featured" : ""}`; },
    description(item) { return item.description; },
    image(item) { return item.image_url; },
    fields: ["name", "description", "price", "category", "image_url", "featured"],
    booleanField: "featured"
  },
  gallery: {
    form: document.querySelector("#gallery-form"),
    list: document.querySelector("#gallery-list"),
    title(item) { return item.caption; },
    details(item) { return item.alt_text; },
    description(item) { return item.image_url; },
    image(item) { return item.image_url; },
    fields: ["image_url", "alt_text", "caption"]
  },
  offers: {
    form: document.querySelector("#offers-form"),
    list: document.querySelector("#offers-list"),
    title(item) { return item.title; },
    details(item) {
      const dates = [item.start_date, item.end_date].filter(Boolean).join(" to ");
      return `${item.offer_label} · ${item.active ? "Active" : "Hidden"}${dates ? ` · ${dates}` : ""}`;
    },
    description(item) { return item.description; },
    fields: ["title", "description", "offer_label", "start_date", "end_date", "active"],
    booleanField: "active"
  }
};

const makeElement = (tagName, className, text) => {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  element.textContent = text || "";
  return element;
};

const renderCollection = (name, items) => {
  const config = collections[name];
  config.list.replaceChildren();
  if (!items.length) {
    config.list.append(makeElement("p", "admin-item-empty", `No ${name} have been added yet.`));
    return;
  }

  items.forEach((item) => {
    const card = makeElement("article", "admin-item");
    const imageUrl = config.image(item);
    if (imageUrl) {
      const image = document.createElement("img");
      image.className = "admin-item-photo";
      image.src = imageUrl;
      image.alt = "";
      image.loading = "lazy";
      card.append(image);
    }

    const copy = document.createElement("div");
    copy.append(
      makeElement("h3", "", config.title(item)),
      makeElement("p", "admin-item-meta", config.details(item))
    );
    if (config.description(item)) copy.append(makeElement("p", "", config.description(item)));
    card.append(copy);

    const actions = makeElement("div", "admin-item-actions");
    const editButton = makeElement("button", "", "Edit");
    editButton.type = "button";
    editButton.addEventListener("click", () => editItem(name, item));
    const deleteButton = makeElement("button", "", "Delete");
    deleteButton.type = "button";
    deleteButton.addEventListener("click", () => deleteItem(name, item));
    actions.append(editButton, deleteButton);
    card.append(actions);
    config.list.append(card);
  });
};

const loadCollection = async (name) => {
  const items = await apiRequest(`/api/admin/${name}`);
  renderCollection(name, items);
};

const loadAllCollections = async () => {
  const results = await Promise.allSettled(Object.keys(collections).map(loadCollection));
  const failures = results.filter((result) => result.status === "rejected");
  if (failures.length) {
    console.error("One or more cafe content lists could not be loaded.", failures);
    setStatus("Some content lists could not be loaded. Please refresh or sign in again.", true);
  } else {
    setStatus("Your changes are saved on this server.");
  }
};

const showDashboard = async () => {
  loginPanel.hidden = true;
  dashboard.hidden = false;
  await loadAllCollections();
};

const editItem = (name, item) => {
  const config = collections[name];
  const form = config.form;
  config.fields.forEach((field) => {
    const control = form.elements.namedItem(field);
    if (field === config.booleanField) {
      control.checked = Boolean(item[field]);
    } else {
      control.value = item[field] === null || item[field] === undefined ? "" : item[field];
    }
  });
  form.dataset.editingId = String(item.id);
  form.querySelector("[data-editing-label]").hidden = false;
  form.scrollIntoView({ behavior: "smooth", block: "center" });
};

const deleteItem = async (name, item) => {
  if (!window.confirm(`Delete "${collections[name].title(item)}"? This cannot be undone.`)) return;
  try {
    await apiRequest(`/api/admin/${name}/${item.id}`, { method: "DELETE" });
    await loadCollection(name);
    setStatus("Item deleted.");
  } catch (error) {
    setStatus(error.message, true);
  }
};

Object.entries(collections).forEach(([name, config]) => {
  config.form.addEventListener("reset", () => {
    delete config.form.dataset.editingId;
    config.form.querySelector("[data-editing-label]").hidden = true;
  });

  config.form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(config.form);
    const payload = Object.fromEntries(formData.entries());
    if (name === "products") payload.price = Number(payload.price);
    if (config.booleanField) payload[config.booleanField] = config.form.elements.namedItem(config.booleanField).checked;

    const editingId = config.form.dataset.editingId;
    const url = editingId ? `/api/admin/${name}/${editingId}` : `/api/admin/${name}`;
    const method = editingId ? "PUT" : "POST";
    try {
      await apiRequest(url, { method, body: JSON.stringify(payload) });
      config.form.reset();
      await loadCollection(name);
      setStatus(`${name.charAt(0).toUpperCase()}${name.slice(1)} saved.`);
    } catch (error) {
      setStatus(error.message, true);
    }
  });
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(loginForm);
  try {
    const result = await apiRequest("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({
        username: formData.get("username"),
        password: formData.get("password")
      })
    });
    csrfToken = result.csrfToken;
    loginForm.reset();
    setStatus("Signed in.");
    await showDashboard();
  } catch (error) {
    setStatus(error.message, true);
  }
});

logoutButton.addEventListener("click", async () => {
  try {
    await apiRequest("/api/admin/logout", { method: "POST" });
    csrfToken = "";
    dashboard.hidden = true;
    loginPanel.hidden = false;
    setStatus("Signed out.");
  } catch (error) {
    setStatus(error.message, true);
  }
});

apiRequest("/api/admin/session")
  .then(async (result) => {
    if (!result.authenticated) return;
    csrfToken = result.csrfToken;
    setStatus("Signed in.");
    await showDashboard();
  })
  .catch((error) => {
    console.error("Could not check the admin session.", error);
    setStatus("Could not connect to the server. Start the cafe server and reload this page.", true);
  });
