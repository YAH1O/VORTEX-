import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://vsangukeqikloygewahu.supabase.co";
const SUPABASE_KEY = "sb_publishable_QbMUUIaGQdickwk50rhnxg_UWmYQG4o";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = (id) => document.getElementById(id);

let adminToken = sessionStorage.getItem("vortex_admin_token") || "";

function showStatus(id, message) {
  $(id).textContent = message;
}

function safeText(value) {
  return String(value ?? "");
}

// EDGE FUNCTION: super-endpoint
async function callAdmin(actionData) {
  const { data, error } = await supabase.functions.invoke("super-endpoint", {
    body: actionData
  });

  if (error) throw error;
  if (!data) throw new Error("Server javob bermadi");
  if (data.error) throw new Error(data.error);
  if (data.success === false) throw new Error(data.message || "Xatolik");

  return data;
}

// MAHSULOTLARNI YUKLASH
async function loadProducts() {
  const container = $("productsList");
  container.textContent = "Mahsulotlar yuklanmoqda...";

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    container.textContent = "Mahsulotlarni yuklashda xatolik: " + error.message;
    return;
  }

  container.replaceChildren();

  if (!data || data.length === 0) {
    container.textContent = "Hozircha mahsulotlar mavjud emas.";
    return;
  }

  data.forEach(product => {
    const card = document.createElement("article");
    card.className = "product-card";

    const imageBox = document.createElement("div");
    imageBox.className = "product-image";

    const imageUrl = product.image1 || product.image2 || product.image3;

    if (imageUrl) {
      const img = document.createElement("img");
      img.src = imageUrl;
      img.alt = safeText(product.name);
      img.loading = "lazy";
      imageBox.appendChild(img);
    } else {
      imageBox.textContent = "VORTEX";
    }

    const info = document.createElement("div");
    info.className = "product-info";

    const name = document.createElement("h3");
    name.textContent = safeText(product.name);

    const price = document.createElement("p");
    price.className = "price";
    price.textContent = Number(product.price).toLocaleString("uz-UZ") + " so'm";

    info.append(name, price);
    card.append(imageBox, info);
    container.appendChild(card);
  });
}

// CHAT
async function loadChat() {
  const container = $("chatMessages");

  const { data, error } = await supabase
    .from("chat")
    .select("username,message,created_at")
    .order("created_at", { ascending: true })
    .limit(50);

  if (error) {
    container.textContent = "Chat xatoligi: " + error.message;
    return;
  }

  container.replaceChildren();

  (data || []).forEach(item => {
    const message = document.createElement("div");
    message.className = "chat-message";

    const username = document.createElement("strong");
    username.textContent = safeText(item.username);

    const text = document.createElement("p");
    text.textContent = safeText(item.message);

    message.append(username, text);
    container.appendChild(message);
  });

  container.scrollTop = container.scrollHeight;
}

$("chatForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = $("chatUsername").value.trim();
  const message = $("chatMessage").value.trim();

  if (!username || !message) return;

  const button = event.submitter;
  button.disabled = true;

  const { error } = await supabase.from("chat").insert({
    username,
    message
  });

  button.disabled = false;

  if (error) {
    alert("Xabar yuborilmadi: " + error.message);
    return;
  }

  $("chatMessage").value = "";
  await loadChat();
});

// CHAT REALTIME
supabase
  .channel("vortex-live-chat")
  .on(
    "postgres_changes",
    { event: "*", schema: "public", table: "chat" },
    loadChat
  )
  .subscribe();

// MUROJAAT YUBORISH
$("complaintForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = $("complaintName").value.trim();
  const message = $("complaintMessage").value.trim();

  if (!name || !message) return;

  const button = event.submitter;
  button.disabled = true;

  const { error } = await supabase.from("complaints").insert({
    name,
    message
  });

  button.disabled = false;

  if (error) {
    alert("Murojaat yuborilmadi: " + error.message);
    return;
  }

  alert("Murojaatingiz yuborildi!");
  $("complaintForm").reset();
});

// ADMIN OYNASINI OCHISH
$("adminButton").addEventListener("click", () => {
  if (adminToken) {
    openAdminPanel();
  } else {
    $("loginModal").classList.remove("hidden");
  }
});

$("closeLogin").addEventListener("click", () => {
  $("loginModal").classList.add("hidden");
});

// ADMIN LOGIN
$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = $("adminName").value.trim();
  const code = $("adminCode").value;

  showStatus("loginStatus", "Tekshirilmoqda...");

  try {
    const data = await callAdmin({
      action: "login",
      name,
      code
    });

    if (!data.token) throw new Error("Token olinmadi");

    adminToken = data.token;
    sessionStorage.setItem("vortex_admin_token", adminToken);

    $("adminCode").value = "";
    $("loginModal").classList.add("hidden");
    $("loginForm").reset();
    showStatus("loginStatus", "");
    openAdminPanel();

  } catch (error) {
    adminToken = "";
    sessionStorage.removeItem("vortex_admin_token");
    showStatus("loginStatus", "SIZ ADMIN EMASSIZ!");
    console.error(error);
  }
});

// ADMIN PANEL
async function openAdminPanel() {
  $("adminPanel").classList.remove("hidden");
  await loadAdminProducts();
  await loadComplaints();
}

// ADMIN MAHSULOTLARI
async function loadAdminProducts() {
  const container = $("adminProducts");
  container.textContent = "Yuklanmoqda...";

  try {
    const { data, error } = await supabase
      .from("products")
      .select("id,name,price")
      .order("created_at", { ascending: false });

    if (error) throw error;

    container.replaceChildren();

    if (!data || data.length === 0) {
      container.textContent = "Mahsulot yo'q.";
      return;
    }

    data.forEach(product => {
      const item = document.createElement("div");
      item.className = "admin-product";

      const title = document.createElement("span");
      title.textContent = `${safeText(product.name)} — ${Number(product.price).toLocaleString("uz-UZ")} so'm`;

      const button = document.createElement("button");
      button.className = "delete-button";
      button.textContent = "O'CHIRISH";

      button.addEventListener("click", async () => {
        if (!confirm("Mahsulotni o'chirmoqchimisiz?")) return;

        button.disabled = true;

        try {
          await callAdmin({
            action: "deleteProduct",
            token: adminToken,
            id: product.id
          });

          await loadProducts();
          await loadAdminProducts();
        } catch (error) {
          alert("O'chirishda xatolik: " + error.message);
          button.disabled = false;
        }
      });

      item.append(title, button);
      container.appendChild(item);
    });

  } catch (error) {
    container.textContent = "Xatolik: " + error.message;
  }
}

// MUROJAATLARNI ADMINDA KO'RISH
async function loadComplaints() {
  const container = $("adminComplaints");
  container.textContent = "Yuklanmoqda...";

  try {
    const data = await callAdmin({
      action: "complaints",
      token: adminToken
    });

    container.replaceChildren();

    if (!data.complaints || data.complaints.length === 0) {
      container.textContent = "Hozircha murojaatlar yo'q.";
      return;
    }

    data.complaints.forEach(item => {
      const box = document.createElement("div");
      box.className = "complaint-item";

      const name = document.createElement("strong");
      name.textContent = safeText(item.name);

      const message = document.createElement("p");
      message.textContent = safeText(item.message);

      box.append(name, message);
      container.appendChild(box);
    });

  } catch (error) {
    container.textContent = "Xatolik: " + error.message;
  }
}

// RASMLARNI BASE64 GA O'GIRISH
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = String(reader.result);
      resolve(result.split(",")[1]);
    };

    reader.onerror = () => reject(new Error("Rasmni o'qib bo'lmadi"));
    reader.readAsDataURL(file);
  });
}

// MAHSULOT QO'SHISH
$("productForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = $("productName").value.trim();
  const price = Number($("productPrice").value);
  const files = Array.from($("productImages").files || []);
  const button = event.submitter;

  if (files.length > 3) {
    showStatus("productStatus", "Maksimum 3 ta rasm tanlang.");
    return;
  }

  for (const file of files) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showStatus("productStatus", "Faqat JPG, PNG yoki WEBP rasmlar.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showStatus("productStatus", "Har bir rasm 2 MB dan kichik bo'lsin.");
      return;
    }
  }

  button.disabled = true;
  showStatus("productStatus", "Mahsulot qo'shilmoqda...");

  try {
    const images = [];

    for (const file of files) {
      images.push({
        type: file.type,
        data: await fileToBase64(file)
      });
    }

    await callAdmin({
      action: "addProduct",
      token: adminToken,
      name,
      price,
      images
    });

    showStatus("productStatus", "Mahsulot muvaffaqiyatli qo'shildi!");
    $("productForm").reset();

    await loadProducts();
    await loadAdminProducts();

  } catch (error) {
    showStatus("productStatus", "Xatolik: " + error.message);
  } finally {
    button.disabled = false;
  }
});

// ADMIN'DAN CHIQISH
$("logoutButton").addEventListener("click", () => {
  adminToken = "";
  sessionStorage.removeItem("vortex_admin_token");
  $("adminPanel").classList.add("hidden");
});

// BOSHLANG'ICH YUKLASH
loadProducts();
loadChat();
