
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://vsangukeqikloygewahu.supabase.co";
const SUPABASE_KEY = "sb_publishable_QbMUUIaGQdickwk50rhnxg_UWmYQG4o";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = (id) => document.getElementById(id);

let isAdmin = false;

function show(id, text) {
  $(id).textContent = text;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

// ADMIN LOGIN
$("adminButton").addEventListener("click", () => {
  $("loginModal").style.display = "flex";
});

$("closeModal").addEventListener("click", () => {
  $("loginModal").style.display = "none";
});

$("loginModal").addEventListener("click", (event) => {
  if (event.target === $("loginModal")) {
    $("loginModal").style.display = "none";
  }
});

$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  show("loginMessage", "Tekshirilmoqda...");

  const email = $("adminEmail").value.trim();
  const password = $("adminPassword").value;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    show("loginMessage", "Email yoki parol noto‘g‘ri!");
    console.error(error);
    return;
  }

  isAdmin = true;
  $("loginModal").style.display = "none";
  $("adminPanel").style.display = "block";
  $("loginForm").reset();

  await loadProducts();
  await loadComplaints();

  $("adminPanel").scrollIntoView({ behavior: "smooth" });
});

$("logoutButton").addEventListener("click", async () => {
  await supabase.auth.signOut();
  isAdmin = false;
  $("adminPanel").style.display = "none";
});

// PRODUCTS
async function loadProducts() {
  const list = $("productList");
  list.innerHTML = "<p>Yuklanmoqda...</p>";

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    console.error("Products error:", error);
    list.innerHTML = "<p>Mahsulotlarni yuklashda xatolik!</p>";
    return;
  }

  if (!data.length) {
    list.innerHTML = "<p>Hozircha mahsulot yo‘q.</p>";
  } else {
    list.innerHTML = data.map((p) => `
      <article class="product-card">
        ${p.image1 ? `<img src="${escapeHTML(p.image1)}" alt="${escapeHTML(p.name)}">` : ""}
        <h3>${escapeHTML(p.name)}</h3>
        <p>${Number(p.price).toLocaleString("uz-UZ")} so‘m</p>
      </article>
    `).join("");
  }

  if (isAdmin) {
    $("adminProductList").innerHTML = data.length
      ? data.map((p) => `
        <div class="admin-item">
          <span>${escapeHTML(p.name)} — ${Number(p.price).toLocaleString("uz-UZ")} so‘m</span>
          <button class="delete-btn" data-id="${p.id}">O‘CHIRISH</button>
        </div>
      `).join("")
      : "<p>Mahsulot yo‘q.</p>";

    $("adminProductList").querySelectorAll("[data-id]").forEach((button) => {
      button.addEventListener("click", () => deleteProduct(button.dataset.id));
    });
  }
}

async function uploadImage(file) {
  if (!file) return null;

  if (!file.type.startsWith("image/")) {
    throw new Error("Faqat rasm fayli yuklash mumkin!");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Rasm 5 MB dan kichik bo‘lishi kerak!");
  }

  const extension = file.name.split(".").pop().toLowerCase();
  const path = `${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, file);

  if (error) throw error;

  const { data } = supabase.storage
    .from("product-images")
    .getPublicUrl(path);

  return data.publicUrl;
}

$("productForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!isAdmin) return;

  const name = $("productName").value.trim();
  const price = Number($("productPrice").value);

  if (!name || !Number.isFinite(price) || price <= 0) {
    show("productStatus", "Mahsulot nomi va narxini tekshiring.");
    return;
  }

  const button = event.submitter;
  button.disabled = true;
  show("productStatus", "Mahsulot yuklanmoqda...");

  try {
    const image1 = await uploadImage($("productImage1").files[0]);
    const image2 = await uploadImage($("productImage2").files[0]);
    const image3 = await uploadImage($("productImage3").files[0]);

    const { error } = await supabase.from("products").insert([{
      name,
      price,
      image1,
      image2,
      image3
    }]);

    if (error) throw error;

    event.target.reset();
    show("productStatus", "Mahsulot qo‘shildi!");
    await loadProducts();

  } catch (error) {
    console.error(error);
    show("productStatus", error.message || "Xatolik yuz berdi!");
  } finally {
    button.disabled = false;
  }
});

async function deleteProduct(id) {
  if (!isAdmin) return;
  if (!confirm("Mahsulotni o‘chirasizmi?")) return;

  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", id);

  if (error) {
    alert("O‘chirishda xatolik: " + error.message);
    return;
  }

  await loadProducts();
}

// COMPLAINTS
$("complaintForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = $("complaintName").value.trim();
  const text = $("complaintText").value.trim();

  if (!name || !text) return;

  show("complaintMessage", "Yuborilmoqda...");

  const { error } = await supabase.from("complaints").insert([{
    name,
    message: text
  }]);

  if (error) {
    console.error(error);
    show("complaintMessage", "Yuborishda xatolik yuz berdi!");
    return;
  }

  event.target.reset();
  show("complaintMessage", "Shikoyatingiz yuborildi!");

  if (isAdmin) await loadComplaints();
});

async function loadComplaints() {
  if (!isAdmin) return;

  const list = $("complaintList");
  list.innerHTML = "<p>Yuklanmoqda...</p>";

  const { data, error } = await supabase
    .from("complaints")
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    console.error(error);
    list.innerHTML = "<p>Shikoyatlarni yuklashda xatolik!</p>";
    return;
  }

  list.innerHTML = data.length
    ? data.map((c) => `
      <div class="admin-item">
        <div>
          <strong>${escapeHTML(c.name)}</strong>
          <p>${escapeHTML(c.message)}</p>
        </div>
      </div>
    `).join("")
    : "<p>Hozircha shikoyat yo‘q.</p>";
}

// LIVE CHAT
async function loadChat() {
  const list = $("chatMessages");

  const { data, error } = await supabase
    .from("chat")
    .select("*")
    .order("id", { ascending: true })
    .limit(100);

  if (error) {
    console.error("Chat error:", error);
    list.textContent = "Chat yuklanmadi!";
    return;
  }

  list.innerHTML = data.map((c) => `
    <div class="chat-message">
      <strong>${escapeHTML(c.username)}:</strong>
      ${escapeHTML(c.message)}
    </div>
  `).join("");

  list.scrollTop = list.scrollHeight;
}

$("chatForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = $("chatName").value.trim();
  const text = $("chatText").value.trim();

  if (!username || !text) return;

  const button = event.submitter;
  button.disabled = true;
  show("chatStatus", "Yuborilmoqda...");

  const { error } = await supabase.from("chat").insert([{
    username,
    message: text
  }]);

  button.disabled = false;

  if (error) {
    console.error(error);
    show("chatStatus", "Xabar yuborilmadi!");
    return;
  }

  $("chatText").value = "";
  show("chatStatus", "Xabar yuborildi!");
  await loadChat();
});

// CHAT REALTIME
supabase
  .channel("vortex-chat")
  .on(
    "postgres_changes",
    {
      event: "INSERT",
      schema: "public",
      table: "chat"
    },
    () => loadChat()
  )
  .subscribe();

// START
async function start() {
  const { data, error } = await supabase.auth.getSession();

  if (error) console.error(error);

  if (data.session) {
    isAdmin = true;
    $("adminPanel").style.display = "block";
    await loadComplaints();
  }

  await loadProducts();
  await loadChat();
}

start();
