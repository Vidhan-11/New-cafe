const cafeWhatsappNumber = "919336426624";
const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

if (menuToggle && navLinks) {
  const closeMenu = () => {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
    navLinks.classList.remove("is-open");
  };

  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Open navigation menu" : "Close navigation menu");
    navLinks.classList.toggle("is-open", !isOpen);
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
      closeMenu();
      menuToggle.focus();
    }
  });
}

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const targetId = link.getAttribute("href").slice(1);
    const target = document.getElementById(targetId);

    if (!target || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }

    event.preventDefault();
    history.pushState(null, "", `#${targetId}`);
    target.scrollIntoView({
      behavior: prefersReducedMotion.matches ? "auto" : "smooth",
      block: "start"
    });
  });
});

const animateButton = (button) => {
  if (prefersReducedMotion.matches || typeof button.animate !== "function") {
    return;
  }

  button.animate(
    [
      { transform: "scale(1)" },
      { transform: "scale(.96)" },
      { transform: "scale(1)" }
    ],
    { duration: 180, easing: "ease-out" }
  );
};

document.querySelectorAll(".button, button, input[type='submit']").forEach((button) => {
  button.addEventListener("click", () => animateButton(button));
});

document.querySelectorAll("form.contact-form, form[data-contact-form], form#contact-form").forEach((form) => {
  ["name", "email", "message"].forEach((fieldName) => {
    const field = form.querySelector(`[name="${fieldName}"]`);
    if (field) {
      field.required = true;
    }
  });

  const emailField = form.querySelector('[name="email"]');
  if (emailField instanceof HTMLInputElement) {
    emailField.type = "email";
  }

  const phoneField = form.querySelector('[name="phone"]');
  const validatePhone = () => {
    if (!phoneField) {
      return;
    }

    const digits = phoneField.value.replace(/\D/g, "");
    phoneField.setCustomValidity(
      phoneField.value.trim() && (digits.length < 7 || digits.length > 15)
        ? "Enter a valid phone number."
        : ""
    );
  };

  if (phoneField) {
    phoneField.addEventListener("input", validatePhone);
    validatePhone();
  }

  form.addEventListener("invalid", (event) => {
    event.target.setAttribute("aria-invalid", "true");
  }, true);

  form.addEventListener("input", (event) => {
    if (event.target.willValidate && event.target.checkValidity()) {
      event.target.removeAttribute("aria-invalid");
    }
  });

  form.addEventListener("submit", (event) => {
    validatePhone();
    if (!form.checkValidity()) {
      event.preventDefault();
      form.reportValidity();
      return;
    }

    event.preventDefault();
    const formData = new FormData(form);
    const message = [
      `Name: ${formData.get("name")}`,
      `Email: ${formData.get("email")}`,
      `Phone: ${formData.get("phone") || "Not provided"}`,
      "",
      "Message:",
      formData.get("message")
    ].join("\n");
    window.location.href = `https://wa.me/${cafeWhatsappNumber}?text=${encodeURIComponent(message)}`;
  });
});

const year = document.querySelector("#current-year");
if (year) {
  year.textContent = String(new Date().getFullYear());
}

let cafeMenu = [
  { name: "Espresso Royale", price: 180, category: "coffee" },
  { name: "Americano", price: 190, category: "coffee" },
  { name: "Hazelnut Cappuccino", price: 250, category: "coffee" },
  { name: "Caramel Macchiato", price: 260, category: "coffee" },
  { name: "Mocha Delight", price: 270, category: "coffee" },
  { name: "Vanilla Latte", price: 230, category: "coffee" },
  { name: "Chocolate Brownie", price: 169, category: "dessert" },
  { name: "Blueberry Cheesecake", price: 229, category: "dessert" },
  { name: "Red Velvet Cake", price: 189, category: "dessert" },
  { name: "Butter Croissant", price: 149, category: "bakery" },
  { name: "Mediterranean Panini", price: 319, category: "meal" },
  { name: "Smoky Paneer Sandwich", price: 299, category: "meal" },
  { name: "Avocado Toast", price: 249, category: "meal" },
  { name: "Garden Veggie Wrap", price: 229, category: "meal" },
  { name: "Cold Brew Reserve", price: 240, category: "cold" },
  { name: "Iced Vanilla Latte", price: 250, category: "cold" },
  { name: "Classic Iced Coffee", price: 220, category: "cold" },
  { name: "Seasonal Fruit Smoothie", price: 230, category: "cold" }
];

const setContentStatus = (message) => {
  let status = document.querySelector(".site-data-status");
  if (!status) {
    status = document.createElement("p");
    status.className = "site-data-status";
    status.setAttribute("role", "status");
    document.querySelector("main").prepend(status);
  }
  status.textContent = message;
};

const requestPublicData = async (resource) => {
  const response = await fetch(`/api/${resource}`);
  if (!response.ok) {
    throw new Error(`The ${resource} request failed with status ${response.status}.`);
  }
  const items = await response.json();
  if (!Array.isArray(items)) {
    throw new Error(`The ${resource} response was not a list.`);
  }
  return items;
};

const categoryTargets = {
  coffee: ["coffee"],
  dessert: ["desserts"],
  bakery: ["desserts"],
  meal: ["sandwiches"],
  cold: ["cold-beverages"]
};

const renderFeaturedProducts = (products) => {
  const grid = document.querySelector(".coffee-grid");
  if (!grid) return;

  const featured = products.filter((item) => item.featured).slice(0, 3);
  const visibleProducts = featured.length ? featured : products.slice(0, 3);
  grid.replaceChildren();

  visibleProducts.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "coffee-card";
    const image = document.createElement("div");
    image.className = "coffee-image";
    image.setAttribute("role", "img");
    image.setAttribute("aria-label", item.name);
    if (item.image_url) {
      const photo = document.createElement("img");
      photo.src = item.image_url;
      photo.alt = "";
      photo.loading = "lazy";
      image.append(photo);
    }

    const tag = document.createElement("span");
    tag.className = "card-tag";
    tag.textContent = item.category.replace("-", " ").toUpperCase();
    const number = document.createElement("span");
    number.className = "coffee-number";
    number.textContent = String(index + 1).padStart(2, "0");
    image.append(tag, number);

    const info = document.createElement("div");
    info.className = "coffee-info";
    const details = document.createElement("div");
    const name = document.createElement("h3");
    name.textContent = item.name;
    const description = document.createElement("p");
    description.textContent = item.description || "";
    details.append(name, description);
    const price = document.createElement("span");
    price.className = "price";
    price.textContent = `₹${item.price}`;
    info.append(details, price);
    card.append(image, info);
    grid.append(card);
  });
};

const renderMenuProducts = (products) => {
  document.querySelectorAll(".menu-category").forEach((section) => {
    const list = section.querySelector(".menu-items");
    if (!list) return;
    const categories = Object.keys(categoryTargets).filter((category) => categoryTargets[category].includes(section.id));
    const items = products.filter((item) => categories.includes(item.category));
    list.replaceChildren();

    items.forEach((item) => {
      const article = document.createElement("article");
      article.className = "menu-item";
      const details = document.createElement("div");
      const name = document.createElement("h3");
      name.textContent = item.name;
      const description = document.createElement("p");
      description.textContent = item.description || "";
      const price = document.createElement("span");
      price.className = "menu-price";
      price.textContent = `₹${item.price}`;
      details.append(name, description);
      article.append(details, price);
      list.append(article);
    });

    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "empty-menu-message";
      empty.textContent = "New menu items are on their way.";
      list.append(empty);
    }
  });
};

const loadProducts = async () => {
  const products = await requestPublicData("products");
  cafeMenu = products.map((item) => ({
    ...item,
    price: Number(item.price),
    category: item.category
  }));
  renderFeaturedProducts(cafeMenu);
  renderMenuProducts(cafeMenu);
};

const loadGallery = async () => {
  const grid = document.querySelector(".gallery-grid");
  if (!grid) return;
  const items = await requestPublicData("gallery");
  grid.replaceChildren();
  items.forEach((item) => {
    const figure = document.createElement("figure");
    figure.className = "gallery-item";
    const image = document.createElement("img");
    image.src = item.image_url;
    image.alt = item.alt_text;
    image.loading = "lazy";
    const caption = document.createElement("figcaption");
    caption.textContent = item.caption;
    figure.append(image, caption);
    grid.append(figure);
  });
};

const loadOffers = async () => {
  const section = document.querySelector(".offers-section");
  const grid = section && section.querySelector(".offers-grid");
  if (!section || !grid) return;
  const offers = await requestPublicData("offers");
  grid.replaceChildren();
  offers.forEach((offer) => {
    const card = document.createElement("article");
    card.className = "offer-card";
    const label = document.createElement("span");
    label.className = "offer-label";
    label.textContent = offer.offer_label;
    const title = document.createElement("h3");
    title.textContent = offer.title;
    const description = document.createElement("p");
    description.textContent = offer.description;
    card.append(label, title, description);
    grid.append(card);
  });
  section.hidden = offers.length === 0;
};

const reportContentError = (error) => {
  console.error("Could not load cafe content from the server.", error);
  setContentStatus("Live menu, gallery, or offer updates are unavailable right now. Showing the saved page content where available.");
};

loadProducts().catch(reportContentError);
loadGallery().catch(reportContentError);
loadOffers().catch(reportContentError);

const cafeGuide = document.createElement("aside");
cafeGuide.className = "cafe-guide";
cafeGuide.innerHTML = `
  <section class="cafe-chat" role="dialog" aria-labelledby="cafe-chat-title" aria-modal="false" hidden>
    <header class="cafe-chat-header">
      <div><span class="cafe-chat-kicker">BREW HAVEN CAFE</span><h2 id="cafe-chat-title">Your cafe guide</h2></div>
      <button class="cafe-chat-close" type="button" aria-label="Close cafe guide">×</button>
    </header>
    <div class="cafe-chat-messages" aria-live="polite" aria-relevant="additions text"></div>
    <div class="cafe-chat-controls"></div>
  </section>
  <button class="cafe-chat-launcher" type="button" aria-expanded="false" aria-controls="cafe-chat">
    <span aria-hidden="true">✳</span> Ask our cafe guide
  </button>
`;

const chatPanel = cafeGuide.querySelector(".cafe-chat");
chatPanel.id = "cafe-chat";
const chatMessages = cafeGuide.querySelector(".cafe-chat-messages");
const chatControls = cafeGuide.querySelector(".cafe-chat-controls");
const chatLauncher = cafeGuide.querySelector(".cafe-chat-launcher");
const chatClose = cafeGuide.querySelector(".cafe-chat-close");
let chatStarted = false;
let visitPurpose = "";

const addChatMessage = (message, sender) => {
  const bubble = document.createElement("p");
  bubble.className = `cafe-chat-message cafe-chat-message-${sender}`;
  bubble.textContent = message;
  chatMessages.append(bubble);
  chatMessages.scrollTop = chatMessages.scrollHeight;
};

const clearChatControls = () => {
  chatControls.replaceChildren();
};

const addChatChoices = (choices) => {
  clearChatControls();
  const group = document.createElement("div");
  group.className = "cafe-chat-choices";

  choices.forEach(({ label, onSelect }) => {
    const button = document.createElement("button");
    button.className = "cafe-chat-choice";
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", onSelect);
    group.append(button);
  });

  chatControls.append(group);
};

const showWelcome = () => {
  addChatMessage("Hi! I can suggest a good time to visit and picks from our menu, or help you prepare an order.", "assistant");
  addChatChoices([
    { label: "Plan a visit", onSelect: startVisitPlan },
    { label: "Place an order", onSelect: () => showOrderForm() }
  ]);
};

const startVisitPlan = () => {
  clearChatControls();
  addChatMessage("Plan a visit", "user");
  addChatMessage("What brings you in?", "assistant");
  addChatChoices([
    { label: "Work or study", onSelect: () => askVisitBudget("work") },
    { label: "Catch up with someone", onSelect: () => askVisitBudget("catchup") },
    { label: "A quick bite", onSelect: () => askVisitBudget("bite") },
    { label: "Coffee and a treat", onSelect: () => askVisitBudget("treat") }
  ]);
};

const askVisitBudget = (purpose) => {
  visitPurpose = purpose;
  const purposeLabels = {
    work: "Work or study",
    catchup: "Catch up with someone",
    bite: "A quick bite",
    treat: "Coffee and a treat"
  };
  addChatMessage(purposeLabels[purpose], "user");
  addChatMessage("What is your food-and-drink budget per person? Enter an amount in rupees and I’ll find menu picks within it.", "assistant");
  clearChatControls();

  const form = document.createElement("form");
  form.className = "cafe-chat-form cafe-budget-form";
  const label = document.createElement("label");
  label.htmlFor = "cafe-budget";
  label.textContent = "Budget per person (₹)";
  const input = document.createElement("input");
  input.id = "cafe-budget";
  input.name = "budget";
  input.type = "number";
  input.min = "1";
  input.step = "1";
  input.placeholder = "e.g. 500";
  input.required = true;
  input.inputMode = "numeric";
  const submit = document.createElement("button");
  submit.className = "cafe-chat-submit";
  submit.type = "submit";
  submit.textContent = "Get suggestions";
  form.append(label, input, submit);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const budget = Number(input.value);
    if (!Number.isFinite(budget) || budget <= 0) return;
    addChatMessage(`My budget is ₹${budget} per person`, "user");
    showVisitSuggestions(budget);
  });
  chatControls.append(form);
  input.focus();
};

const showVisitSuggestions = (budget) => {
  if (!cafeMenu.length) {
    addChatMessage("Our menu is temporarily unavailable, so I can't make a recommendation right now. Please try again later.", "assistant");
    addChatChoices([{ label: "Start over", onSelect: startVisitPlan }]);
    return;
  }

  const preferenceOrder = {
    work: ["cold", "coffee", "bakery", "dessert", "meal"],
    catchup: ["coffee", "dessert", "bakery", "cold", "meal"],
    bite: ["meal", "bakery", "cold", "coffee", "dessert"],
    treat: ["dessert", "bakery", "coffee", "cold", "meal"]
  };
  const picks = cafeMenu
    .filter((item) => item.price <= budget)
    .sort((first, second) => {
      const order = preferenceOrder[visitPurpose];
      return order.indexOf(first.category) - order.indexOf(second.category) || first.price - second.price;
    })
    .slice(0, 3);
  const visitTimes = {
    work: "9:00–11:00 AM is a nice window to settle in for work or study.",
    catchup: "4:00–6:00 PM is a lovely time for a relaxed catch-up.",
    bite: "11:00 AM–1:00 PM works well for a lunch-time bite.",
    treat: "3:00–5:00 PM is just right for a coffee and something sweet."
  };

  addChatMessage(`${visitTimes[visitPurpose]} These are suggestions rather than live crowd updates; we’re open daily from 7:00 AM to 10:00 PM.`, "assistant");

  if (!picks.length) {
    const lowestPrice = Math.min(...cafeMenu.map((item) => item.price));
    addChatMessage(`I couldn't find a menu item within ₹${budget}. Our menu starts at ₹${lowestPrice}. Try a higher budget or order from the full menu.`, "assistant");
    addChatChoices([
      { label: "Try another budget", onSelect: () => askVisitBudget(visitPurpose) },
      { label: "Place an order", onSelect: () => showOrderForm() }
    ]);
    return;
  }

  addChatMessage(`Here are a few picks within your ₹${budget} budget:`, "assistant");
  clearChatControls();
  const list = document.createElement("div");
  list.className = "cafe-chat-picks";
  picks.forEach((item) => {
    const button = document.createElement("button");
    button.className = "cafe-chat-pick";
    button.type = "button";
    button.textContent = `Order ${item.name} · ₹${item.price}`;
    button.addEventListener("click", () => showOrderForm(item.name));
    list.append(button);
  });
  chatControls.append(list);
  const actions = document.createElement("div");
  actions.className = "cafe-chat-choices";
  const orderButton = document.createElement("button");
  orderButton.className = "cafe-chat-choice";
  orderButton.type = "button";
  orderButton.textContent = "Choose any menu item";
  orderButton.addEventListener("click", () => showOrderForm());
  actions.append(orderButton);
  chatControls.append(actions);
};

const showOrderForm = (selectedItem = "") => {
  addChatMessage("Place an order", "user");
  if (!cafeMenu.length) {
    addChatMessage("The menu is temporarily unavailable, so I can't prepare an order right now. Please try again later.", "assistant");
    addChatChoices([{ label: "Start over", onSelect: startVisitPlan }]);
    return;
  }

  addChatMessage("Choose an item and quantity. I’ll prepare an order message for the cafe on WhatsApp.", "assistant");
  clearChatControls();

  const form = document.createElement("form");
  form.className = "cafe-chat-form cafe-order-form";
  const nameLabel = document.createElement("label");
  nameLabel.htmlFor = "cafe-order-name";
  nameLabel.textContent = "Your name";
  const nameInput = document.createElement("input");
  nameInput.id = "cafe-order-name";
  nameInput.name = "customerName";
  nameInput.type = "text";
  nameInput.autocomplete = "name";
  nameInput.maxLength = 80;
  nameInput.placeholder = "Name for the order";
  nameInput.required = true;

  const itemLabel = document.createElement("label");
  itemLabel.htmlFor = "cafe-order-item";
  itemLabel.textContent = "Menu item";
  const itemSelect = document.createElement("select");
  itemSelect.id = "cafe-order-item";
  itemSelect.name = "item";
  itemSelect.required = true;
  const prompt = document.createElement("option");
  prompt.value = "";
  prompt.textContent = "Choose an item";
  prompt.disabled = true;
  prompt.selected = !selectedItem;
  itemSelect.append(prompt);
  cafeMenu.forEach((item) => {
    const option = document.createElement("option");
    option.value = item.name;
    option.textContent = `${item.name} · ₹${item.price}`;
    option.selected = item.name === selectedItem;
    itemSelect.append(option);
  });

  const quantityLabel = document.createElement("label");
  quantityLabel.htmlFor = "cafe-order-quantity";
  quantityLabel.textContent = "Quantity";
  const quantityInput = document.createElement("input");
  quantityInput.id = "cafe-order-quantity";
  quantityInput.name = "quantity";
  quantityInput.type = "number";
  quantityInput.min = "1";
  quantityInput.max = "20";
  quantityInput.step = "1";
  quantityInput.value = "1";
  quantityInput.required = true;
  quantityInput.inputMode = "numeric";

  const notesLabel = document.createElement("label");
  notesLabel.htmlFor = "cafe-order-notes";
  notesLabel.textContent = "Notes (optional)";
  const notesInput = document.createElement("input");
  notesInput.id = "cafe-order-notes";
  notesInput.name = "notes";
  notesInput.type = "text";
  notesInput.maxLength = 160;
  notesInput.placeholder = "Any special request?";

  const submit = document.createElement("button");
  submit.className = "cafe-chat-submit";
  submit.type = "submit";
  submit.textContent = "Review order";
  form.append(nameLabel, nameInput, itemLabel, itemSelect, quantityLabel, quantityInput, notesLabel, notesInput, submit);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const quantity = Number(quantityInput.value);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      quantityInput.setCustomValidity("Choose a quantity from 1 to 20.");
      quantityInput.reportValidity();
      quantityInput.setCustomValidity("");
      return;
    }

    const item = cafeMenu.find((menuItem) => menuItem.name === itemSelect.value);
    if (!item) return;
    const customerName = nameInput.value.trim();
    if (!customerName) {
      nameInput.setCustomValidity("Enter your name for the order.");
      nameInput.reportValidity();
      nameInput.setCustomValidity("");
      return;
    }
    const notes = notesInput.value.trim();
    const total = item.price * quantity;
    const orderLines = [
      "Brew Haven Cafe order",
      `Name: ${customerName}`,
      `Item: ${quantity} × ${item.name}`,
      `Total: ₹${total}`,
      notes ? `Notes: ${notes}` : ""
    ].filter(Boolean);
    const whatsappUrl = `https://wa.me/${cafeWhatsappNumber}?text=${encodeURIComponent(orderLines.join("\n"))}`;

    addChatMessage(`${quantity} × ${item.name} · ₹${total}`, "user");
    addChatMessage("Your order message is ready. To notify the cafe and request confirmation, send it on WhatsApp to +91 93364 26624. This website can't send or confirm orders automatically.", "assistant");
    clearChatControls();
    const link = document.createElement("a");
    link.className = "cafe-chat-submit cafe-whatsapp-link";
    link.href = whatsappUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Send order on WhatsApp";
    chatControls.append(link);
  });
  chatControls.append(form);
  nameInput.focus();
};

const openCafeGuide = () => {
  chatPanel.hidden = false;
  chatLauncher.setAttribute("aria-expanded", "true");
  if (!chatStarted) {
    chatStarted = true;
    showWelcome();
  }
  chatClose.focus();
};

const closeCafeGuide = () => {
  chatPanel.hidden = true;
  chatLauncher.setAttribute("aria-expanded", "false");
  chatLauncher.focus();
};

chatLauncher.addEventListener("click", openCafeGuide);
chatClose.addEventListener("click", closeCafeGuide);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !chatPanel.hidden) closeCafeGuide();
});
document.body.append(cafeGuide);