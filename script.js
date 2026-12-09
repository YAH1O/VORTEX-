
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// SUPABASE
const SUPABASE_URL = "https://vsangukeqikloygewahu.supabase.co";
const SUPABASE_KEY = "sb_publishable_QbMUUIaGQdickwk50rhnxg_UWmYQG4o";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ADMIN EMAIL
const ADMIN_EMAIL = "YOUR_ADMIN_EMAIL";

let products = [];
let selectedProduct = null;
let currentUser = null;
let chatChannel = null;

const $ = id => document.getElementById(id);

// UMUMIY FUNKSIYALAR

function money(value) {
  return Number(value || 0).toLocaleString("uz-UZ") + " so'm";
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

function showModal(id) {
  $(id).classList.add("active");
}

function closeModal(id) {
  $(id).classList.remove("active");
}

function setStatus(id, message) {
  $(id).textContent = message;
}

// MODALLAR

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    closeModal(button.dataset.close);
  });
});

document.querySelectorAll(".modal").forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) {
      modal.classList.remove("active");
    }
  });
});

// KUN / TUN TEMASI

function applyTheme(theme) {
  document.body.classList.toggle("light-theme", theme === "light");
  $("themeToggle").textContent = theme === "light" ? "🌙" : "☀️";
}

const savedTheme = localStorage.getItem("vortex-theme") || "dark";
applyTheme(savedTheme);

$("themeToggle").addEventListener("click", () => {
  const nextTheme = document.body.classList.contains("light-theme")
    ? "dark"
    : "light";

  localStorage.setItem("vortex-theme", nextTheme);
  applyTheme(nextTheme);
});

// MAHSULOTLAR

async function loadProducts() {
  $("productsList").innerHTML =
    '<p class="loading">Mahsulotlar yuklanmoqda...</p>';

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    $("productsList").textContent =
      "Mahsulotlarni yuklashda xatolik.";
    return;
  }

  products = data || [];
  renderProducts();
}

function renderProducts() {
  // MAHSULOTLAR SONI AVTOMATIK HISOBLANADI
  $("productCount").textContent = products.length + " ta mahsulot";
  $("adminProductCount").textContent = products.length + " ta mahsulot";

  if (!products.length) {
    $("productsList").innerHTML =
      "<p>Hozircha mahsulot yo'q.</p>";
    renderAdminProducts();
    return;
  }

  $("productsList").innerHTML = products.map(product => `
    <article class="product-card" data-id="${escapeHTML(product.id)}">
      <img
        src="${escapeHTML(product.image1 || "")}"
        alt="${escapeHTML(product.name)}"
        loading="lazy"
      >
      <div class="product-info">
        <h3>${escapeHTML(product.name)}</h3>
        <p class="product-price">${money(product.price)}</p>
        <button class="main-btn" type="button">BATAFSIL</button>
      </div>
    </article>
  `).join("");

  document.querySelectorAll(".product-card").forEach(card => {
    card.addEventListener("click", () => {
      const product = products.find(
        item => String(item.id) === card.dataset.id
      );

      if (product) openProduct(product);
    });
  });

  renderAdminProducts();
}

// MAHSULOT TAFSILOTLARI

function openProduct(product) {
  selectedProduct = product;

  $("detailName").textContent = product.name;
  $("detailPrice").textContent = money(product.price);
  $("detailMainImage").src = product.image1 || "";

  const images = [
    product.image1,
    product.image2,
    product.image3
  ];

  images.forEach((url, index) => {
    const thumb = $("detailThumb" + (index + 1));

    thumb.src = url || "";
    thumb.style.display = url ? "block" : "none";

    thumb.onclick = () => {
      if (url) $("detailMainImage").src = url;
    };
  });

  const advantages = String(product.advantages || "")
    .split("\n")
    .map(item => item.trim())
    .filter(Boolean);

  $("detailAdvantages").innerHTML = advantages.length
    ? advantages.map(item => `<li>${escapeHTML(item)}</li>`).join("")
    : "<li>Ma'lumot kiritilmagan.</li>";

  showModal("productModal");
}

// BUYURTMA OCHISH

$("buyProductBtn").addEventListener("click", () => {
  if (!selectedProduct) return;

  $("orderProductName").value = selectedProduct.name;
  $("orderProductPrice").value = money(selectedProduct.price);

  $("orderStatus").textContent = "";

  closeModal("productModal");
  showModal("orderModal");
});

// BUYURTMA YUBORISH

$("orderForm").addEventListener("submit", async event => {
  event.preventDefault();

  const button = event.submitter;
  button.disabled = true;

  setStatus("orderStatus", "Buyurtma yuborilmoqda...");

  try {
    const order = {
      product_name: $("orderProductName").value,
      product_price: selectedProduct?.price || 0,
      customer_name: $("orderName").value.trim(),
      phone: $("orderPhone").value.trim(),
      telegram: $("orderTelegram").value.trim(),
      address: $("orderAddress").value.trim()
    };

    const { error } = await supabase
      .from("orders")
      .insert(order);

    if (error) throw error;

    setStatus("orderStatus", "Buyurtmangiz muvaffaqiyatli yuborildi!");

    $("orderForm").reset();

  } catch (error) {
    console.error(error);
    setStatus("orderStatus", "Buyurtma yuborilmadi. Sozlamalarni tekshiring.");
  } finally {
    button.disabled = false;
  }
});

// SHIKOYAT YUBORISH

$("complaintForm").addEventListener("submit", async event => {
  event.preventDefault();

  const button = event.submitter;
  button.disabled = true;

  setStatus("complaintStatus", "Yuborilmoqda...");

  try {
    const complaint = {
      name: $("complaintName").value.trim(),
      message: $("complaintMessage").value.trim()
    };

    const { error } = await supabase
      .from("complaints")
      .insert(complaint);

    if (error) throw error;

    setStatus("complaintStatus", "Shikoyatingiz yuborildi!");
    $("complaintForm").reset();

  } catch (error) {
    console.error(error);
    setStatus("complaintStatus", "Xatolik yuz berdi.");
  } finally {
    button.disabled = false;
  }
});

// UMUMIY LIVE CHAT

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

  $("chatMessages").scrollTop =
    $("chatMessages").scrollHeight;
}

// REALTIME CHAT

function startRealtimeChat() {
  if (chatChannel) return;

  chatChannel = supabase
    .channel("vortex-public-chat")
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages"
      },
      payload => {
        const message = payload.new;

        const div = document.createElement("div");
        div.className = "chat-message";

        const strong = document.createElement("strong");
        strong.textContent = message.username + ": ";

        div.appendChild(strong);
        div.appendChild(
          document.createTextNode(message.message)
        );

        $("chatMessages").appendChild(div);
        $("chatMessages").scrollTop =
          $("chatMessages").scrollHeight;
      }
    )
    .subscribe();
}

$("chatForm").addEventListener("submit", async event => {
  event.preventDefault();

  const button = event.submitter;
  button.disabled = true;

  setStatus("chatStatus", "Xabar yuborilmoqda...");

  try {
    const message = {
      username: $("chatUsername").value.trim(),
      message: $("chatMessage").value.trim()
    };

    const { error } = await supabase
      .from("messages")
      .insert(message);

    if (error) throw error;

    $("chatMessage").value = "";
    setStatus("chatStatus", "Xabar yuborildi!");

  } catch (error) {
    console.error(error);
    setStatus("chatStatus", "Xabar yuborilmadi.");
  } finally {
    button.disabled = false;
  }
});

// ADMIN LOGIN

$("adminButton").addEventListener("click", () => {
  if (currentUser) {
    $("adminPanel").classList.remove("hidden");
    $("adminPanel").scrollIntoView({ behavior: "smooth" });
  } else {
    showModal("loginModal");
  }
});

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const button = event.submitter;
  button.disabled = true;

  setStatus("loginStatus", "Tekshirilmoqda...");

  try {
    const email = $("adminEmail").value.trim();
    const password = $("adminPassword").value;

    if (email.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      throw new Error("Admin email noto'g'ri!");
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    currentUser = data.user;

    closeModal("loginModal");
    $("loginForm").reset();

    $("adminPanel").classList.remove("hidden");

    await loadAdminData();

    $("adminPanel").scrollIntoView({ behavior: "smooth" });

  } catch (error) {
    console.error(error);
    setStatus("loginStatus", error.message || "Kirish amalga oshmadi.");
  } finally {
    button.disabled = false;
  }
});

// ADMIN SESSIONNI TEKSHIRISH

async function checkAdminSession() {
  const { data } = await supabase.auth.getSession();

  const user = data.session?.user;

  if (user && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    currentUser = user;
  } else {
    currentUser = null;
  }
}

// ADMIN CHIQISH

$("adminLogout").addEventListener("click", async () => {
  await supabase.auth.signOut();

  currentUser = null;

  $("adminPanel").classList.add("hidden");
  $("loginForm").reset();
});

// RASM YUKLASH

async function uploadImage(file) {
  if (!file) return null;

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error("Faqat JPG, PNG yoki WEBP rasm yuklang.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Rasm hajmi 5 MB dan oshmasin.");
  }

  const extension = file.name.split(".").pop().toLowerCase();

  const path =
    Date.now() + "-" +
    Math.random().toString(36).slice(2) +
    "." + extension;

  const { error } = await supabase.storage
    .from("products")
    .upload(path, file);

  if (error) throw error;

  const { data } = supabase.storage
    .from("products")
    .getPublicUrl(path);

  return data.publicUrl;
}

// YANGI MAHSULOT QO'SHISH

$("addProductForm").addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) {
    setStatus("addProductStatus", "Avval admin sifatida kiring.");
    return;
  }

  const button = event.submitter;
  button.disabled = true;

  setStatus("addProductStatus", "Mahsulot yuklanmoqda...");

  try {
    const name = $("productName").value.trim();
    const price = Number($("productPrice").value);

    if (!name || !Number.isFinite(price) || price < 0) {
      throw new Error("Mahsulot ma'lumotlarini tekshiring.");
    }

    const file1 = $("productImage1").files[0];
    const file2 = $("productImage2").files[0];
    const file3 = $("productImage3").files[0];

    if (!file1) {
      throw new Error("Birinchi rasm majburiy.");
    }

    const image1 = await uploadImage(file1);
    const image2 = await uploadImage(file2);
    const image3 = await uploadImage(file3);

    const advantages = $("productAdvantages").value
      .split("\n")
      .map(item => item.trim())
      .filter(Boolean)
      .join("\n");

    const { error } = await supabase
      .from("products")
      .insert({
        name,
        price,
        image1,
        image2,
        image3,
        advantages
      });

    if (error) throw error;

    setStatus("addProductStatus", "Mahsulot qo'shildi!");

    $("addProductForm").reset();

    await loadProducts();
    await loadAdminData();

  } catch (error) {
    console.error(error);
    setStatus("addProductStatus", error.message || "Xatolik yuz berdi.");
  } finally {
    button.disabled = false;
  }
});

// ADMIN MAHSULOTLARI

function renderAdminProducts() {
  if (!currentUser) return;

  $("adminProductsList").innerHTML = products.map(product => `
    <div class="admin-item">
      <div>
        <strong>${escapeHTML(product.name)}</strong>
        <p>${money(product.price)}</p>
      </div>
      <button type="button" data-delete="${escapeHTML(product.id)}">
        O'CHIRISH
      </button>
    </div>
  `).join("");

  document.querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", async () => {
      if (!currentUser) return;

      if (!confirm("Mahsulotni o'chirmoqchimisiz?")) return;

      button.disabled = true;

      try {
        const { error } = await supabase
          .from("products")
          .delete()
          .eq("id", button.dataset.delete);

        if (error) throw error;

        await loadProducts();

      } catch (error) {
        console.error(error);
        alert("Mahsulotni o'chirishda xatolik.");
      } finally {
        button.disabled = false;
      }
    });
  });
}

// ADMIN BUYURTMALARI VA SHIKOYATLARI

async function loadAdminData() {
  if (!currentUser) return;

  renderAdminProducts();

  $("adminOrdersList").textContent = "Yuklanmoqda...";
  $("adminComplaintsList").textContent = "Yuklanmoqda...";

  const { data: orders, error: ordersError } = await supabase
    .from("orders")
    .select("*")
    .order("id", { ascending: false });

  if (ordersError) {
    $("adminOrdersList").textContent = "Buyurtmalarni yuklashda xatolik.";
  } else {
    $("adminOrdersList").innerHTML = (orders || []).map(order => `
      <div class="admin-item">
        <div>
          <strong>${escapeHTML(order.customer_name)}</strong>
          <p>Mahsulot: ${escapeHTML(order.product_name)}</p>
          <p>Narxi: ${money(order.product_price)}</p>
          <p>Telefon: ${escapeHTML(order.phone)}</p>
          <p>Telegram: ${escapeHTML(order.telegram)}</p>
          <p>Manzil: ${escapeHTML(order.address)}</p>
        </div>
      </div>
    `).join("") || "Hozircha buyurtma yo'q.";
  }

  const { data: complaints, error: complaintsError } = await supabase
    .from("complaints")
    .select("*")
    .order("id", { ascending: false });

  if (complaintsError) {
    $("adminComplaintsList").textContent = "Shikoyatlarni yuklashda xatolik.";
  } else {
    $("adminComplaintsList").innerHTML = (complaints || []).map(item => `
      <div class="admin-item">
        <div>
          <strong>${escapeHTML(item.name)}</strong>
          <p>${escapeHTML(item.message)}</p>
        </div>
      </div>
    `).join("") || "Hozircha shikoyat yo'q.";
  }
}

// SAYTNI ISHGA TUSHIRISH

async function startStore() {
  await checkAdminSession();

  await loadProducts();
  await loadMessages();

  startRealtimeChat();

  if (currentUser) {
    await loadAdminData();
  }
}

startStore();
