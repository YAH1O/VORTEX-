
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://vsangukeqikloygewahu.supabase.co";
const SUPABASE_KEY = "sb_publishable_QbMUUIaGQdickwk50rhnxg_UWmYQG4o";
const FUNCTION_URL = `${SUPABASE_URL}/functions/v1/super-endpoint`;

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = id => document.getElementById(id);

let products = [];
let selectedProduct = null;
let adminToken = sessionStorage.getItem("vortex_admin_token");

function money(value) {
  return Number(value || 0).toLocaleString("uz-UZ") + " so'm";
}

function message(id, text) {
  if ($(id)) $(id).textContent = text;
}

function showModal(id) {
  $(id)?.classList.add("show");
}

function closeModal(id) {
  $(id)?.classList.remove("show");
}

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

// MODALLAR
document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => closeModal(button.dataset.close));
});

document.querySelectorAll(".modal").forEach(modal => {
  modal.addEventListener("click", e => {
    if (e.target === modal) modal.classList.remove("show");
  });
});

// ADMIN A TUGMASI
$("adminButton")?.addEventListener("click", () => {
  showModal("loginModal");
});

// SUPABASE EDGE FUNCTION
async function api(action, data = {}, auth = true) {
  const headers = {
    "Content-Type": "application/json",
    "apikey": SUPABASE_KEY
  };

  if (auth && adminToken) {
    headers.Authorization = `Bearer ${adminToken}`;
  }

  const response = await fetch(FUNCTION_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({ action, ...data })
  });

  const result = await response.json().catch(() => ({
    error: "Server javobi noto‘g‘ri"
  }));

  if (!response.ok) {
    throw new Error(result.error || result.message || "Server xatosi");
  }

  return result;
}

// MAHSULOTLAR SONI
function updateProductCount() {
  const count = products.length;

  if ($("productCount")) {
    $("productCount").textContent = `${count} ta mahsulot`;
  }

  if ($("adminProductCount")) {
    $("adminProductCount").textContent = `${count} ta mahsulot`;
  }
}

// MAHSULOTLARNI YUKLASH
async function loadProducts() {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;

  products = data || [];

  renderProducts();
  updateProductCount();
}

// MAHSULOTLARNI SAYTDA KO‘RSATISH
function renderProducts() {
  const list = $("productsList");
  if (!list) return;

  if (!products.length) {
    list.innerHTML = '<p class="loading">Hozircha mahsulot yo‘q.</p>';
    return;
  }

  list.innerHTML = products.map(p => `
    <article class="product-card">
      <img src="${safe(p.image1)}" alt="${safe(p.name)}">
      <div class="product-card-info">
        <h3>${safe(p.name)}</h3>
        <div class="price">${money(p.price)}</div>
        <button class="main-btn" data-product="${safe(p.id)}">KO‘RISH</button>
      </div>
    </article>
  `).join("");

  list.querySelectorAll("[data-product]").forEach(btn => {
    btn.addEventListener("click", () => openProduct(btn.dataset.product));
  });
}

// MAHSULOTNI OCHISH
function openProduct(id) {
  selectedProduct = products.find(p => String(p.id) === String(id));
  if (!selectedProduct) return;

  $("detailName").textContent = selectedProduct.name;
  $("detailPrice").textContent = money(selectedProduct.price);

  const images = [
    selectedProduct.image1,
    selectedProduct.image2,
    selectedProduct.image3
  ].filter(Boolean);

  $("detailMainImage").src = images[0] || "";

  ["detailThumb1", "detailThumb2", "detailThumb3"].forEach((id, i) => {
    const el = $(id);

    el.src = images[i] || "";
    el.style.display = images[i] ? "block" : "none";

    el.onclick = () => {
      if (images[i]) $("detailMainImage").src = images[i];
    };
  });

  let advantages = selectedProduct.advantages || [];

  if (typeof advantages === "string") {
    try {
      advantages = JSON.parse(advantages);
    } catch {
      advantages = advantages.split("\n");
    }
  }

  $("detailAdvantages").innerHTML =
    (Array.isArray(advantages) ? advantages : [])
      .map(item => `<li>${safe(item)}</li>`)
      .join("") || "<li>Ma'lumot tez orada qo‘shiladi.</li>";

  showModal("productModal");
}

// SOTIB OLISH
$("buyProductBtn")?.addEventListener("click", () => {
  if (!selectedProduct) return;

  $("orderProductName").value = selectedProduct.name;
  $("orderProductPrice").value = money(selectedProduct.price);

  closeModal("productModal");
  showModal("orderModal");
});

// BUYURTMA YUBORISH
$("orderForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  if (!selectedProduct) return;

  const button = e.submitter;
  if (button) button.disabled = true;

  message("orderStatus", "Buyurtma yuborilmoqda...");

  try {
    await api("createOrder", {
      product_id: selectedProduct.id,
      product_name: selectedProduct.name,
      product_price: selectedProduct.price,
      customer_name: $("orderName").value.trim(),
      phone: $("orderPhone").value.trim(),
      telegram: $("orderTelegram").value.trim(),
      address: $("orderAddress").value.trim()
    }, false);

    message("orderStatus", "Buyurtmangiz qabul qilindi!");
    $("orderForm").reset();
    selectedProduct = null;

  } catch (err) {
    message("orderStatus", "Xato: " + err.message);
  } finally {
    if (button) button.disabled = false;
  }
});

// ADMIN LOGIN
$("loginForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  message("loginStatus", "Tekshirilmoqda...");

  try {
    const result = await api("login", {
      name: $("adminName").value.trim(),
      code: $("adminCode").value
    }, false);

    adminToken = result.token;
    sessionStorage.setItem("vortex_admin_token", adminToken);

    closeModal("loginModal");
    $("adminPanel").classList.remove("hidden");

    await loadAdminData();

  } catch (err) {
    message("loginStatus", "Xato: " + err.message);
  }
});

// ADMIN MA'LUMOTLARI
async function loadAdminData() {
  try {
    const [orderData, complaintData] = await Promise.all([
      api("orders"),
      api("complaints")
    ]);

    renderOrders(orderData.orders || orderData.data || []);
    renderComplaints(complaintData.complaints || complaintData.data || []);

    renderAdminProducts();

  } catch (err) {
    message("adminOrdersList", "Ma'lumotlarni yuklashda xato: " + err.message);
  }
}

// ADMIN MAHSULOTLARI
function renderAdminProducts() {
  const list = $("adminProductsList");
  if (!list) return;

  list.innerHTML = products.map(p => `
    <div class="admin-item">
      <span>${safe(p.name)} — ${money(p.price)}</span>
      <button class="delete-btn" data-delete="${safe(p.id)}">O‘CHIRISH</button>
    </div>
  `).join("") || "Mahsulot yo‘q";

  list.querySelectorAll("[data-delete]").forEach(btn => {
    btn.addEventListener("click", async () => {
      if (!confirm("Mahsulotni o‘chirasizmi?")) return;

      try {
        await api("deleteProduct", { id: btn.dataset.delete });

        await loadProducts();
        renderAdminProducts();

      } catch (err) {
        alert(err.message);
      }
    });
  });
}

// BUYURTMALAR
function renderOrders(items) {
  $("adminOrdersList").innerHTML = items.map(o => `
    <div class="admin-item">
      <div>
        <b>${safe(o.product_name)}</b><br>
        ${safe(o.customer_name)} · ${safe(o.phone)}<br>
        Telegram: ${safe(o.telegram)}<br>
        Manzil: ${safe(o.address)}<br>
        ${money(o.product_price)}
      </div>
    </div>
  `).join("") || "Hozircha buyurtma yo‘q";
}

// SHIKOYATLAR
function renderComplaints(items) {
  $("adminComplaintsList").innerHTML = items.map(c => `
    <div class="admin-item">
      <div>
        <b>${safe(c.name)}</b><br>
        ${safe(c.message)}
      </div>
    </div>
  `).join("") || "Shikoyatlar yo‘q";
}

// YANGI MAHSULOT QO‘SHISH
$("addProductForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  const button = e.submitter;
  if (button) button.disabled = true;

  message("addProductStatus", "Mahsulot yuklanmoqda...");

  try {
    if (!adminToken) throw new Error("Admin tizimiga qayta kiring.");

    const form = new FormData();

    form.append("action", "addProduct");
    form.append("name", $("productName").value.trim());
    form.append("price", $("productPrice").value);

    form.append(
      "advantages",
      JSON.stringify(
        $("productAdvantages").value
          .split("\n")
          .map(x => x.trim())
          .filter(Boolean)
      )
    );

    ["productImage1", "productImage2", "productImage3"].forEach((id, i) => {
      const file = $(id).files[0];
      if (file) form.append(`image${i + 1}`, file);
    });

    const response = await fetch(FUNCTION_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        apikey: SUPABASE_KEY
      },
      body: form
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(result.error || "Mahsulot qo‘shilmadi");
    }

    message("addProductStatus", "Mahsulot muvaffaqiyatli qo‘shildi!");

    $("addProductForm").reset();

    await loadProducts();
    renderAdminProducts();

  } catch (err) {
    message("addProductStatus", "Xato: " + err.message);
  } finally {
    if (button) button.disabled = false;
  }
});

// ADMIN'DAN CHIQISH
$("adminLogout")?.addEventListener("click", () => {
  adminToken = null;

  sessionStorage.removeItem("vortex_admin_token");

  $("adminPanel").classList.add("hidden");
});

// SHIKOYAT YUBORISH
$("complaintForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  try {
    const { error } = await supabase.from("complaints").insert({
      name: $("complaintName").value.trim(),
      message: $("complaintMessage").value.trim()
    });

    if (error) throw error;

    message("complaintStatus", "Shikoyat yuborildi!");
    $("complaintForm").reset();

  } catch (err) {
    message("complaintStatus", "Xato: " + err.message);
  }
});

// CHATNI YUKLASH
async function loadChat() {
  const { data, error } = await supabase
    .from("chat")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) throw error;

  renderChat(data || []);
}

// CHAT XABARLARI
function renderChat(items) {
  $("chatMessages").innerHTML = items.map(m => `
    <div class="chat-message">
      <b>${safe(m.username)}</b>: ${safe(m.message)}
    </div>
  `).join("") || "Hozircha xabar yo‘q";

  $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
}

// CHAT YUBORISH
$("chatForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  const { error } = await supabase.from("chat").insert({
    username: $("chatUsername").value.trim(),
    message: $("chatMessage").value.trim()
  });

  if (error) {
    alert(error.message);
    return;
  }

  $("chatMessage").value = "";
});

// CHAT REALTIME
supabase.channel("vortex-chat")
  .on(
    "postgres_changes",
    { event: "INSERT", schema: "public", table: "chat" },
    () => loadChat()
  )
  .subscribe();

// SAYTNI ISHGA TUSHIRISH
async function start() {
  try {
    await loadProducts();
  } catch (err) {
    message("productsList", "Mahsulotlarni yuklash xatosi: " + err.message);
  }

  try {
    await loadChat();
  } catch (err) {
    message("chatMessages", "Chat xatosi: " + err.message);
  }

  if (adminToken) {
    try {
      await api("validate");

      $("adminPanel").classList.remove("hidden");

      await loadAdminData();

    } catch {
      adminToken = null;
      sessionStorage.removeItem("vortex_admin_token");
    }
  }
}

start();
