
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://vsangukeqikloygewahu.supabase.co";
const SUPABASE_KEY = "sb_publishable_QbMUUIaGQdickwk50rhnxg_UWmYQG4o";

const ADMIN_NAME = "ADMIN-YAHYO";
const ADMIN_EMAIL = "ADMIN_EMAILINGNI_SHU_YERGA_YOZ";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id);

const adminButton = $("adminButton");
const loginModal = $("loginModal");
const adminPanel = $("adminPanel");

function show(el, display = "block") {
  if (el) el.style.display = display;
}

function hide(el) {
  if (el) el.style.display = "none";
}

function msg(text) {
  alert(text);
}

function status(id, text) {
  if ($(id)) $(id).textContent = text;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[c]);
}

// ADMIN BUTTON: faqat admin hisobiga kirganda ko‘rinadi
async function checkAdmin() {
  const { data, error } = await supabase.auth.getSession();

  if (error) console.error(error);

  const user = data?.session?.user;
  const isAdmin = Boolean(
    user &&
    ADMIN_EMAIL !== "ADMIN_EMAILINGNI_SHU_YERGA_YOZ" &&
    user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  adminButton.style.display = isAdmin ? "inline-block" : "none";
  hide(adminPanel);

  if (isAdmin) {
    await loadAdminProducts();
    await loadComplaints();
  }
}

adminButton.addEventListener("click", () => {
  show(adminPanel);
  adminPanel.scrollIntoView({ behavior: "smooth" });
});

$("closeModal").addEventListener("click", () => hide(loginModal));

loginModal.addEventListener("click", e => {
  if (e.target === loginModal) hide(loginModal);
});

// ADMIN LOGIN
$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();

  const name = $("adminName").value.trim();
  const password = $("adminPassword").value;

  if (name !== ADMIN_NAME) {
    status("loginMessage", "Admin nomi noto‘g‘ri!");
    return;
  }

  if (ADMIN_EMAIL === "ADMIN_EMAILINGNI_SHU_YERGA_YOZ") {
    status("loginMessage", "Script ichidagi ADMIN_EMAIL ni to‘ldiring.");
    return;
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password
  });

  if (error) {
    status("loginMessage", "Login yoki parol noto‘g‘ri!");
    console.error(error);
    return;
  }

  $("loginForm").reset();
  hide(loginModal);
  await checkAdmin();
});

// SESSION
supabase.auth.onAuthStateChange(() => {
  setTimeout(checkAdmin, 0);
});

checkAdmin();

// LOGOUT
$("logoutButton").addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    msg(error.message);
    return;
  }

  hide(adminPanel);
  adminButton.style.display = "none";
  msg("Hisobdan chiqildi!");
});

// PRODUCTS
async function loadProducts() {
  const list = $("productList");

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
    list.textContent = "Mahsulotlar hozircha yo‘q.";
    return;
  }

  list.innerHTML = data.map(p => {
    const images = [p.image1, p.image2, p.image3].filter(Boolean);

    return `
      <article class="product-card">
        ${images.map(url =>
          `<img src="${escapeHTML(url)}" alt="Mahsulot rasmi">`
        ).join("")}
        <h3>${escapeHTML(p.name)}</h3>
        <p>${Number(p.price).toLocaleString("uz-UZ")} so‘m</p>
      </article>
    `;
  }).join("");
}

// ADMIN PRODUCTS
async function loadAdminProducts() {
  const list = $("adminProductList");

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Mahsulotlarni olishda xatolik!";
    console.error(error);
    return;
  }

  list.innerHTML = (data || []).map(p => `
    <div class="admin-product">
      ${escapeHTML(p.name)} — ${escapeHTML(p.price)}
      <button type="button" data-delete="${p.id}">O‘CHIRISH</button>
    </div>
  `).join("") || "Mahsulotlar yo‘q.";
}

// IMAGE UPLOAD
async function uploadImage(file) {
  if (!file) return null;

  if (!file.type.startsWith("image/")) {
    throw new Error("Faqat rasm faylini tanlang!");
  }

  const path = `${Date.now()}-${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, file);

  if (error) throw error;

  return supabase.storage
    .from("product-images")
    .getPublicUrl(path).data.publicUrl;
}

// ADD PRODUCT
$("productForm").addEventListener("submit", async e => {
  e.preventDefault();

  try {
    const name = $("productName").value.trim();
    const price = Number($("productPrice").value);

    if (!name || !Number.isFinite(price) || price <= 0) {
      throw new Error("Mahsulot nomi va narxini tekshiring!");
    }

    const image1 = await uploadImage($("productImage1").files[0]);
    const image2 = await uploadImage($("productImage2").files[0]);
    const image3 = await uploadImage($("productImage3").files[0]);

    const { error } = await supabase.from("products").insert([{
      name, price, image1, image2, image3
    }]);

    if (error) throw error;

    $("productForm").reset();
    status("productStatus", "Mahsulot qo‘shildi!");

    await loadProducts();
    await loadAdminProducts();

  } catch (error) {
    console.error(error);
    status("productStatus", "Xatolik: " + error.message);
  }
});

// DELETE PRODUCT
$("adminProductList").addEventListener("click", async e => {
  const button = e.target.closest("[data-delete]");
  if (!button) return;

  if (!confirm("Mahsulotni o‘chirmoqchimisiz?")) return;

  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", button.dataset.delete);

  if (error) {
    msg("O‘chirishda xatolik: " + error.message);
    return;
  }

  await loadProducts();
  await loadAdminProducts();
});

// COMPLAINT FORM
$("complaintForm").addEventListener("submit", async e => {
  e.preventDefault();

  const name = $("complaintName").value.trim();
  const complaint = $("complaintText").value.trim();

  const { error } = await supabase.from("complaints").insert([{
    name,
    message: complaint
  }]);

  if (error) {
    console.error(error);
    status("complaintMessage", "Xabar yuborilmadi: " + error.message);
    return;
  }

  $("complaintForm").reset();
  status("complaintMessage", "Xabaringiz yuborildi!");
});

// LOAD COMPLAINTS
async function loadComplaints() {
  const list = $("complaintList");

  const { data, error } = await supabase
    .from("complaints")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Shikoyatlarni yuklashda xatolik!";
    console.error(error);
    return;
  }

  list.innerHTML = (data || []).map(c => `
    <div class="complaint-item">
      <strong>${escapeHTML(c.name)}</strong>
      <p>${escapeHTML(c.message)}</p>
    </div>
  `).join("") || "Shikoyatlar yo‘q.";
}

// LIVE CHAT
async function loadChat() {
  const list = $("chatMessages");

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

  list.innerHTML = (data || []).map(c => `
    <div class="chat-message">
      <strong>${escapeHTML(c.username)}</strong>
      <p>${escapeHTML(c.message)}</p>
    </div>
  `).join("");

  list.scrollTop = list.scrollHeight;
}

// SEND CHAT
$("chatForm").addEventListener("submit", async e => {
  e.preventDefault();

  const username = $("chatName").value.trim();
  const text = $("chatText").value.trim();

  if (!username || !text) return;

  const { error } = await supabase.from("chat").insert([{
    username,
    message: text
  }]);

  if (error) {
    console.error(error);
    status("chatStatus", "Xabar yuborilmadi: " + error.message);
    return;
  }

  $("chatText").value = "";
  status("chatStatus", "Xabar yuborildi!");
});

// REALTIME CHAT
supabase.channel("vortex-live-chat")
  .on("postgres_changes", {
    event: "*",
    schema: "public",
    table: "chat"
  }, loadChat)
  .subscribe();

// START
loadProducts();
loadChat();
