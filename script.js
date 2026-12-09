
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://vsangukeqikloygewahu.supabase.co";
const SUPABASE_KEY = "sb_publishable_QbMUUIaGQdickwk50rhnxg_UWmYQG4o";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const ADMIN_NAME = "ADMIN-YAHYO";
const ADMIN_PASSWORD = "A9638686a";

let products = [];
let selectedProduct = null;

const $ = (id) => document.getElementById(id);

function money(value) {
  return Number(value || 0).toLocaleString("uz-UZ") + " so'm";
}

function showModal(id) {
  $(id).classList.add("active");
}

function closeModal(id) {
  $(id).classList.remove("active");
}

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => closeModal(button.dataset.close));
});

document.querySelectorAll(".modal").forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) modal.classList.remove("active");
  });
});

async function loadProducts() {
  $("productsList").innerHTML = '<p class="loading">Mahsulotlar yuklanmoqda...</p>';

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    $("productsList").textContent = "Mahsulotlarni yuklashda xatolik.";
    return;
  }

  products = data || [];
  renderProducts();
}

function renderProducts() {
  $("productCount").textContent = products.length + " ta mahsulot";
  $("adminProductCount").textContent = products.length + " ta mahsulot";

  if (!products.length) {
    $("productsList").innerHTML = "<p>Hozircha mahsulot yo'q.</p>";
    return;
  }

  $("productsList").innerHTML = products.map(product => `
    <article class="product-card" data-id="${product.id}">
      <img src="${escapeHTML(product.image1 || "")}" alt="${escapeHTML(product.name)}">
      <div class="product-info">
        <h3>${escapeHTML(product.name)}</h3>
        <p class="product-price">${money(product.price)}</p>
        <button class="main-btn" type="button">BATAFSIL</button>
      </div>
    </article>
  `).join("");

  document.querySelectorAll(".product-card").forEach(card => {
    card.addEventListener("click", () => {
      const product = products.find(p => String(p.id) === card.dataset.id);
      if (product) openProduct(product);
    });
  });

  renderAdminProducts();
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function openProduct(product) {
  selectedProduct = product;

  $("detailName").textContent = product.name;
  $("detailPrice").textContent = money(product.price);
  $("detailMainImage").src = product.image1 || "";

  const images = [product.image1, product.image2, product.image3];

  images.forEach((image, index) => {
    const thumb = $("detailThumb" + (index + 1));
    thumb.src = image || "";
    thumb.style.display = image ? "block" : "none";

    thumb.onclick = () => {
      if (image) $("detailMainImage").src = image;
    };
  });

  const advantages = Array.isArray(product.advantages)
    ? product.advantages
    : String(product.advantages || "").split("\n");

  $("detailAdvantages").innerHTML = advantages
    .filter(Boolean)
    .map(item => `<li>${escapeHTML(item)}</li>`)
    .join("");

  showModal("productModal");
}

$("buyProductBtn").addEventListener("click", () => {
  if (!selectedProduct) return;

  $("orderProductName").value = selectedProduct.name;
  $("orderProductPrice").value = money(selectedProduct.price);

  closeModal("productModal");
  $("orderStatus").textContent = "";
  showModal("orderModal");
});

$("orderForm").addEventListener("submit", async event => {
  event.preventDefault();

  const button = event.submitter;
  button.disabled = true;
  $("orderStatus").textContent = "Buyurtma yuborilmoqda...";

  const order = {
    product_name: $("orderProductName").value,
    product_price: selectedProduct?.price || 0,
    customer_name: $("orderName").value.trim(),
    phone: $("orderPhone").value.trim(),
    telegram: $("orderTelegram").value.trim(),
    address: $("orderAddress").value.trim()
  };

  const { error } = await supabase.from("orders").insert(order);

  button.disabled = false;

  if (error) {
    $("orderStatus").textContent = "Xatolik: buyurtma yuborilmadi.";
    return;
  }

  $("orderStatus").textContent = "Buyurtmangiz muvaffaqiyatli yuborildi!";
  $("orderForm").reset();
});

$("complaintForm").addEventListener("submit", async event => {
  event.preventDefault();

  $("complaintStatus").textContent = "Yuborilmoqda...";

  const complaint = {
    name: $("complaintName").value.trim(),
    message: $("complaintMessage").value.trim()
  };

  const { error } = await supabase.from("complaints").insert(complaint);

  if (error) {
    $("complaintStatus").textContent = "Xatolik yuz berdi.";
    return;
  }

  $("complaintStatus").textContent = "Xabaringiz yuborildi!";
  $("complaintForm").reset();
});

$("chatForm").addEventListener("submit", async event => {
  event.preventDefault();

  const message = {
    username: $("chatUsername").value.trim(),
    message: $("chatMessage").value.trim()
  };

  const { error } = await supabase.from("messages").insert(message);

  if (error) {
    alert("Xabar yuborilmadi.");
    return;
  }

  $("chatMessage").value = "";
  loadMessages();
});

async function loadMessages() {
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .order("id", { ascending: true })
    .limit(100);

  if (error) {
    $("chatMessages").textContent = "Chatni yuklashda xatolik.";
    return;
  }

  $("chatMessages").innerHTML = (data || []).map(message => `
    <div class="chat-message">
      <strong>${escapeHTML(message.username)}:</strong>
      ${escapeHTML(message.message)}
    </div>
  `).join("");

  $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
}

$("adminButton").addEventListener("click", () => {
  showModal("loginModal");
});

$("loginForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("adminName").value.trim();
  const password = $("adminCode").value;

  if (name === ADMIN_NAME && password === ADMIN_PASSWORD) {
    closeModal("loginModal");
    $("adminPanel").classList.remove("hidden");
    $("loginStatus").textContent = "";
    loadAdminData();
    $("adminPanel").scrollIntoView({ behavior: "smooth" });
  } else {
    $("loginStatus").textContent = "Admin nomi yoki kodi noto'g'ri!";
  }
});

$("adminLogout").addEventListener("click", () => {
  $("adminPanel").classList.add("hidden");
  $("loginForm").reset();
});

$("addProductForm").addEventListener("submit", async event => {
  event.preventDefault();

  const button = event.submitter;
  button.disabled = true;
  $("addProductStatus").textContent = "Mahsulot qo'shilmoqda...";

  try {
    const name = $("productName").value.trim();
    const price = Number($("productPrice").value);
    const advantages = $("productAdvantages").value
      .split("\n")
      .map(item => item.trim())
      .filter(Boolean);

    const files = [
      $("productImage1").files[0],
      $("productImage2").files[0],
      $("productImage3").files[0]
    ];

    if (!files[0]) throw new Error("Asosiy rasmni tanlang.");

    const images = [];

    for (const file of files) {
      if (!file) {
        images.push(null);
        continue;
      }

      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        throw new Error("Rasm formati noto'g'ri.");
      }

      if (file.size > 5 * 1024 * 1024) {
        throw new Error("Rasm hajmi 5 MB dan oshmasin.");
      }

      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

      const { error: uploadError } = await supabase.storage
        .from("products")
        .upload(path, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("products").getPublicUrl(path);
      images.push(data.publicUrl);
    }

    const { error } = await supabase.from("products").insert({
      name,
      price,
      image1: images[0],
      image2: images[1],
      image3: images[2],
      advantages
    });

    if (error) throw error;

    $("addProductStatus").textContent = "Mahsulot muvaffaqiyatli qo'shildi!";
    $("addProductForm").reset();

    await loadProducts();
    await loadAdminData();

  } catch (error) {
    $("addProductStatus").textContent = error.message || "Xatolik yuz berdi.";
  } finally {
    button.disabled = false;
  }
});

function renderAdminProducts() {
  $("adminProductsList").innerHTML = products.map(product => `
    <div class="admin-item">
      <div>
        <strong>${escapeHTML(product.name)}</strong>
        <p>${money(product.price)}</p>
      </div>
      <button type="button" data-delete="${product.id}">O'CHIRISH</button>
    </div>
  `).join("");

  document.querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", async () => {
      if (!confirm("Mahsulotni o'chirmoqchimisiz?")) return;

      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", button.dataset.delete);

      if (error) {
        alert("O'chirishda xatolik.");
        return;
      }

      await loadProducts();
    });
  });
}

async function loadAdminData() {
  renderAdminProducts();

  const { data: orders, error: ordersError } = await supabase
    .from("orders")
    .select("*")
    .order("id", { ascending: false });

  $("adminOrdersList").innerHTML = ordersError
    ? "Buyurtmalarni yuklashda xatolik."
    : (orders || []).map(order => `
      <div class="admin-item">
        <div>
          <strong>${escapeHTML(order.customer_name)}</strong>
          <p>${escapeHTML(order.product_name)} — ${money(order.product_price)}</p>
          <p>${escapeHTML(order.phone)}</p>
          <p>${escapeHTML(order.telegram)}</p>
          <p>${escapeHTML(order.address)}</p>
        </div>
      </div>
    `).join("") || "Hozircha buyurtma yo'q.";

  const { data: complaints, error: complaintsError } = await supabase
    .from("complaints")
    .select("*")
    .order("id", { ascending: false });

  $("adminComplaintsList").innerHTML = complaintsError
    ? "Shikoyatlarni yuklashda xatolik."
    : (complaints || []).map(item => `
      <div class="admin-item">
        <div>
          <strong>${escapeHTML(item.name)}</strong>
          <p>${escapeHTML(item.message)}</p>
        </div>
      </div>
    `).join("") || "Hozircha shikoyat yo'q.";
}

loadProducts();
loadMessages();

setInterval(loadMessages, 5000);
