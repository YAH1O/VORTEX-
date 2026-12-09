
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://vsangukeqikloygewahu.supabase.co";
const SUPABASE_KEY = "sb_publishable_QbMUUIaGQdickwk50rhnxg_UWmYQG4o";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = id => document.getElementById(id);
let adminToken = null;
let chatChannel = null;

function setStatus(id, message, type = "") {
  const el = $(id);
  if (!el) return;
  el.textContent = message;
  el.className = "status " + type;
}

async function adminRequest(action, extra = {}) {
  const { data, error } = await supabase.functions.invoke("vortex-admin-login", {
    body: { action, token: adminToken, ...extra }
  });
  if (error) throw new Error(error.message || "Server bilan aloqa xatosi");
  if (!data?.success) throw new Error(data?.message || data?.error || "So‘rov bajarilmadi");
  return data;
}

// MAHSULOTLARNI KO‘RSATISH
async function loadProducts() {
  const list = $("productList");
  list.textContent = "Mahsulotlar yuklanmoqda...";

  const { data, error } = await supabase
    .from("products")
    .select("id,name,price,image1,image2,image3")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Mahsulotlarni yuklab bo‘lmadi.";
    console.error(error);
    return;
  }

  list.replaceChildren();
  if (!data?.length) {
    list.textContent = "Hozircha mahsulot yo‘q.";
    return;
  }

  data.forEach(product => {
    const images = [product.image1, product.image2, product.image3].filter(Boolean);
    const card = document.createElement("article");
    card.className = "product-card";

    const photo = document.createElement("div");
    photo.className = "product-photo";
    const mainImage = document.createElement("img");
    mainImage.src = images[0] || "";
    mainImage.alt = product.name;
    mainImage.loading = "lazy";
    photo.append(mainImage);

    if (images.length > 1) {
      const count = document.createElement("span");
      count.className = "photo-count";
      count.textContent = `${images.length} RASM`;
      photo.append(count);
    }

    const info = document.createElement("div");
    info.className = "product-info";
    const title = document.createElement("h3");
    title.textContent = product.name;
    const price = document.createElement("div");
    price.className = "price";
    price.textContent = Number(product.price).toLocaleString("uz-UZ") + " so‘m";
    info.append(title, price);

    if (images.length > 1) {
      const thumbs = document.createElement("div");
      thumbs.className = "product-thumbs";
      images.forEach(url => {
        const thumb = document.createElement("img");
        thumb.src = url;
        thumb.alt = "Mahsulot rasmi";
        thumb.loading = "lazy";
        thumb.addEventListener("click", () => { mainImage.src = url; });
        thumbs.append(thumb);
      });
      info.append(thumbs);
    }

    card.append(photo, info);
    list.append(card);
  });
}

// RASMNI BASE64 QILISH
async function fileToBase64(file) {
  if (!file) return null;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Faqat JPG, PNG yoki WEBP rasm tanlang.");
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error("Har bir rasm 2 MB dan kichik bo‘lishi kerak.");
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return {
    name: file.name,
    type: file.type,
    data: btoa(binary)
  };
}

// ADMIN LOGIN
$("adminButton").addEventListener("click", () => {
  $("loginModal").classList.add("open");
  $("loginMessage").textContent = "";
});

$("closeModal").addEventListener("click", () => {
  $("loginModal").classList.remove("open");
});

$("loginModal").addEventListener("click", event => {
  if (event.target === $("loginModal")) $("loginModal").classList.remove("open");
});

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector("button[type=submit]");
  button.disabled = true;
  setStatus("loginMessage", "Tekshirilmoqda...");

  try {
    const { data, error } = await supabase.functions.invoke("vortex-admin-login", {
      body: {
        action: "login",
        name: $("adminName").value.trim(),
        code: $("adminPassword").value
      }
    });

    if (error) throw new Error(error.message);
    if (!data?.success || !data.token) {
      throw new Error("SIZ ADMIN EMASSIZ!");
    }

    adminToken = data.token;
    $("loginModal").classList.remove("open");
    $("adminPanel").classList.add("open");
    $("adminPanel").scrollIntoView({ behavior: "smooth" });
    $("adminPassword").value = "";
    await loadAdminData();
  } catch (error) {
    setStatus("loginMessage", error.message || "SIZ ADMIN EMASSIZ!", "error");
  } finally {
    button.disabled = false;
  }
});

// ADMIN MA'LUMOTLARI
async function loadAdminData() {
  try {
    const [productsData, complaintsData] = await Promise.all([
      adminRequest("products"),
      adminRequest("complaints")
    ]);

    const productList = $("adminProductList");
    productList.replaceChildren();

    productsData.products.forEach(product => {
      const row = document.createElement("div");
      row.className = "admin-product";
      const name = document.createElement("span");
      name.textContent = `${product.name} — ${Number(product.price).toLocaleString("uz-UZ")} so‘m`;
      const del = document.createElement("button");
      del.className = "delete-btn";
      del.textContent = "O‘CHIRISH";
      del.addEventListener("click", async () => {
        if (!confirm("Mahsulotni o‘chirmoqchimisiz?")) return;
        try {
          await adminRequest("deleteProduct", { id: product.id });
          await loadAdminData();
          await loadProducts();
        } catch (error) {
          alert(error.message);
        }
      });
      row.append(name, del);
      productList.append(row);
    });

    const complaintList = $("complaintList");
    complaintList.replaceChildren();

    if (!complaintsData.complaints.length) {
      complaintList.textContent = "Hozircha shikoyat yo‘q.";
    }

    complaintsData.complaints.forEach(item => {
      const row = document.createElement("div");
      row.className = "complaint-item";
      const name = document.createElement("strong");
      name.textContent = item.name;
      const message = document.createElement("p");
      message.textContent = item.message;
      row.append(name, message);
      complaintList.append(row);
    });
  } catch (error) {
    if (error.message.includes("ADMIN")) {
      adminToken = null;
      $("adminPanel").classList.remove("open");
    }
    alert(error.message);
  }
}

// MAHSULOT QO‘SHISH
$("productForm").addEventListener("submit", async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector("button[type=submit]");
  button.disabled = true;
  setStatus("productStatus", "Mahsulot va rasmlar yuklanmoqda...");

  try {
    const files = [
      $("productImage1").files[0],
      $("productImage2").files[0],
      $("productImage3").files[0]
    ].filter(Boolean);

    if (!files.length) throw new Error("Kamida bitta rasm tanlang.");

    const images = await Promise.all(files.map(fileToBase64));

    await adminRequest("addProduct", {
      name: $("productName").value.trim(),
      price: Number($("productPrice").value),
      images
    });

    $("productForm").reset();
    setStatus("productStatus", "Mahsulot muvaffaqiyatli qo‘shildi!", "success");
    await loadProducts();
    await loadAdminData();
  } catch (error) {
    setStatus("productStatus", error.message, "error");
  } finally {
    button.disabled = false;
  }
});

// ADMIN CHIQISH
$("logoutButton").addEventListener("click", () => {
  adminToken = null;
  $("adminPanel").classList.remove("open");
  $("loginForm").reset();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// SHIKOYAT YUBORISH
$("complaintForm").addEventListener("submit", async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector("button");
  button.disabled = true;
  setStatus("complaintMessage", "Yuborilmoqda...");

  try {
    const { error } = await supabase.from("complaints").insert({
      name: $("complaintName").value.trim(),
      message: $("complaintText").value.trim()
    });
    if (error) throw error;
    $("complaintForm").reset();
    setStatus("complaintMessage", "Shikoyat yuborildi!", "success");
  } catch (error) {
    setStatus("complaintMessage", error.message, "error");
  } finally {
    button.disabled = false;
  }
});

// LIVE CHAT
function addChatMessage(item) {
  const container = $("chatMessages");
  const row = document.createElement("div");
  row.className = "chat-message";
  const name = document.createElement("strong");
  name.textContent = item.username;
  const message = document.createElement("p");
  message.textContent = item.message;
  row.append(name, message);
  container.append(row);
  container.scrollTop = container.scrollHeight;
}

async function loadChat() {
  const container = $("chatMessages");
  container.replaceChildren();

  const { data, error } = await supabase
    .from("chat")
    .select("id,username,message,created_at")
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) {
    setStatus("chatStatus", "Chat yuklanmadi: " + error.message, "error");
    return;
  }

  data.forEach(addChatMessage);

  if (chatChannel) await supabase.removeChannel(chatChannel);

  chatChannel = supabase.channel("vortex-live-chat")
    .on("postgres_changes", {
      event: "INSERT",
      schema: "public",
      table: "chat"
    }, payload => addChatMessage(payload.new))
    .subscribe();
}

$("chatForm").addEventListener("submit", async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector("button");
  button.disabled = true;

  try {
    const { error } = await supabase.from("chat").insert({
      username: $("chatName").value.trim(),
      message: $("chatText").value.trim()
    });
    if (error) throw error;
    $("chatText").value = "";
    setStatus("chatStatus", "Xabar yuborildi!", "success");
  } catch (error) {
    setStatus("chatStatus", error.message, "error");
  } finally {
    button.disabled = false;
  }
});

loadProducts();
loadChat();
