
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// SUPABASE
const SUPABASE_URL = "https://vsangukeqikloygewahu.supabase.co";
const SUPABASE_KEY = "sb_publishable_QbMUUIaGQdickwk50rhnxg_UWmYQG4o";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ADMIN
const ADMIN_NAME = "ADMIN-YAHYO";
const ADMIN_EMAIL = "BU_YERGA_SUPABASE_AUTH_EMAILINGNI_YOZ";

const $ = (id) => document.getElementById(id);

function message(text) {
  alert(text);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function show(element, display = "block") {
  if (element) element.style.display = display;
}

function hide(element) {
  if (element) element.style.display = "none";
}

// ADMIN LOGIN MODAL
const loginModal = $("loginModal");

document.querySelectorAll("#adminButton, #openAdmin, .admin-btn")
  .forEach(button => {
    button.addEventListener("click", () => show(loginModal, "flex"));
  });

$("closeLogin")?.addEventListener("click", () => hide(loginModal));

// ADMIN LOGIN
$("loginForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = $("adminName")?.value.trim();
  const password = $("adminPassword")?.value;

  if (name !== ADMIN_NAME) {
    message("Admin nomi noto‘g‘ri!");
    return;
  }

  if (!ADMIN_EMAIL || ADMIN_EMAIL.includes("BU_YERGA")) {
    message("script.js ichidagi ADMIN_EMAIL joyiga Supabase Auth emailingni yoz!");
    return;
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password
  });

  if (error) {
    message("Email yoki parol noto‘g‘ri!");
    return;
  }

  hide(loginModal);
  $("loginForm").reset();
  message("Admin panelga xush kelibsiz!");
});

// AUTH CHECK
async function checkAdmin() {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;

  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  if (isAdmin) {
    show($("adminPanel"));
    await loadAdminProducts();
    await loadComplaints();
  } else {
    hide($("adminPanel"));
  }
}

supabase.auth.onAuthStateChange(() => {
  setTimeout(checkAdmin, 0);
});

checkAdmin();

// LOGOUT
$("logoutButton")?.addEventListener("click", async () => {
  await supabase.auth.signOut();
  hide($("adminPanel"));
  message("Admin paneldan chiqdingiz.");
});

// PRODUCTS
async function loadProducts() {
  const list = $("productList");
  if (!list) return;

  list.innerHTML = "Yuklanmoqda...";

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Mahsulotlarni yuklashda xatolik!";
    console.error(error);
    return;
  }

  if (!data?.length) {
    list.textContent = "Hozircha mahsulotlar yo‘q.";
    return;
  }

  list.innerHTML = data.map(product => {
    const images = [product.image1, product.image2, product.image3]
      .filter(Boolean);

    return `
      <article class="product-card">
        ${images.length
          ? `<img src="${escapeHTML(images[0])}" alt="${escapeHTML(product.name)}">`
          : ""}
        <h3>${escapeHTML(product.name)}</h3>
        <p>${Number(product.price).toLocaleString("uz-UZ")} so'm</p>
        ${images.slice(1).map(img =>
          `<img src="${escapeHTML(img)}" alt="Mahsulot rasmi">`
        ).join("")}
      </article>
    `;
  }).join("");
}

// ADMIN PRODUCT LIST
async function loadAdminProducts() {
  const list = $("adminProductList");
  if (!list) return;

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Mahsulotlarni olishda xatolik!";
    console.error(error);
    return;
  }

  list.innerHTML = (data || []).map(product => `
    <div class="admin-product">
      <span>${escapeHTML(product.name)} — ${escapeHTML(product.price)}</span>
      <button type="button" data-delete-product="${product.id}">
        O‘CHIRISH
      </button>
    </div>
  `).join("") || "Mahsulotlar yo‘q.";
}

// UPLOAD IMAGE
async function uploadImage(file) {
  if (!file) return null;

  if (!file.type.startsWith("image/")) {
    throw new Error("Faqat rasm faylini tanlang!");
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${Date.now()}-${Math.random().toString(36).slice(2)}-${safeName}`;

  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, file);

  if (error) throw error;

  const { data } = supabase.storage
    .from("product-images")
    .getPublicUrl(path);

  return data.publicUrl;
}

// ADD PRODUCT
$("productForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = $("productName")?.value.trim();
  const price = Number($("productPrice")?.value);

  if (!name || !Number.isFinite(price) || price <= 0) {
    message("Mahsulot nomi va narxini to‘g‘ri kiriting!");
    return;
  }

  try {
    const image1 = await uploadImage($("productImage1")?.files[0]);
    const image2 = await uploadImage($("productImage2")?.files[0]);
    const image3 = await uploadImage($("productImage3")?.files[0]);

    const { error } = await supabase.from("products").insert([{
      name,
      price,
      image1,
      image2,
      image3
    }]);

    if (error) throw error;

    message("Mahsulot qo‘shildi!");
    $("productForm").reset();

    await loadProducts();
    await loadAdminProducts();

  } catch (error) {
    console.error(error);
    message("Mahsulot qo‘shilmadi: " + error.message);
  }
});

// DELETE PRODUCT
$("adminProductList")?.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-delete-product]");
  if (!button) return;

  if (!confirm("Mahsulotni o‘chirmoqchimisiz?")) return;

  const id = button.dataset.deleteProduct;

  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", id);

  if (error) {
    message("O‘chirishda xatolik: " + error.message);
    return;
  }

  message("Mahsulot o‘chirildi!");
  await loadProducts();
  await loadAdminProducts();
});

// COMPLAINT FORM
$("complaintForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = $("complaintName")?.value.trim();
  const complaint = $("complaintText")?.value.trim();

  if (!name || !complaint) return;

  const { error } = await supabase.from("complaints").insert([{
    name,
    message: complaint
  }]);

  if (error) {
    message("Xabar yuborilmadi!");
    console.error(error);
    return;
  }

  message("Xabaringiz yuborildi!");
  $("complaintForm").reset();
});

// ADMIN COMPLAINTS
async function loadComplaints() {
  const list = $("complaintList");
  if (!list) return;

  const { data, error } = await supabase
    .from("complaints")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Shikoyatlarni yuklashda xatolik!";
    console.error(error);
    return;
  }

  list.innerHTML = (data || []).map(item => `
    <div class="complaint-item">
      <strong>${escapeHTML(item.name)}</strong>
      <p>${escapeHTML(item.message)}</p>
    </div>
  `).join("") || "Hozircha xabarlar yo‘q.";
}

// LIVE CHAT
async function loadChat() {
  const list = $("chatMessages");
  if (!list) return;

  const { data, error } = await supabase
    .from("chat")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) {
    list.textContent = "Chat yuklanmadi!";
    console.error(error);
    return;
  }

  list.innerHTML = (data || []).map(item => `
    <div class="chat-message">
      <strong>${escapeHTML(item.username)}</strong>
      <p>${escapeHTML(item.message)}</p>
    </div>
  `).join("");

  list.scrollTop = list.scrollHeight;
}

// SEND CHAT MESSAGE
$("chatForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = $("chatName")?.value.trim();
  const text = $("chatText")?.value.trim();

  if (!username || !text) return;

  const { error } = await supabase.from("chat").insert([{
    username,
    message: text
  }]);

  if (error) {
    message("Xabar yuborilmadi!");
    console.error(error);
    return;
  }

  $("chatText").value = "";
});

// REALTIME CHAT
supabase
  .channel("vortex-live-chat")
  .on(
    "postgres_changes",
    {
      event: "*",
      schema: "public",
      table: "chat"
    },
    () => loadChat()
  )
  .subscribe();

// START
loadProducts();
loadChat();
