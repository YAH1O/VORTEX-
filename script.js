
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://vsangukeqikloygewahu.supabase.co";
const SUPABASE_KEY = "sb_publishable_QbMUUIaGQdickwk50rhnxg_UWmYQG4o";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

let products = [];
let selectedProduct = null;
let selectedImages = [];
let adminToken = sessionStorage.getItem("vortex_admin_token") || "";

const $ = id => document.getElementById(id);

function show(id) {
  $(id)?.classList.add("show");
}

function hide(id) {
  $(id)?.classList.remove("show");
}

function money(value) {
  return Number(value).toLocaleString("uz-UZ") + " so'm";
}

function message(id, text) {
  if ($(id)) $(id).textContent = text;
}

async function adminAction(action, extra = {}) {
  const { data, error } = await supabase.functions.invoke("super-endpoint", {
    body: {
      action,
      token: adminToken,
      ...extra
    }
  });

  if (error) throw new Error(error.message || "Server xatosi");
  if (data?.error) throw new Error(data.error);
  if (data?.success === false) throw new Error(data.message || "Xatolik");

  return data;
}

// PRODUCTS
async function loadProducts() {
  const list = $("productsList");
  list.innerHTML = "<p>Yuklanmoqda...</p>";

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Mahsulotlarni yuklashda xatolik: " + error.message;
    return;
  }

  products = data || [];

  if (!products.length) {
    list.textContent = "Hozircha mahsulot yo'q.";
    return;
  }

  list.innerHTML = "";

  products.forEach(product => {
    const card = document.createElement("article");
    card.className = "product-card";

    const img = document.createElement("img");
    img.src = product.image1 || "";
    img.alt = product.name;
    img.loading = "lazy";

    const title = document.createElement("h3");
    title.textContent = product.name;

    const price = document.createElement("p");
    price.textContent = money(product.price);

    const button = document.createElement("button");
    button.textContent = "BATAFSIL KO'RISH";
    button.addEventListener("click", () => openProduct(product));

    card.append(img, title, price, button);
    list.appendChild(card);
  });
}

// PRODUCT GALLERY
function openProduct(product) {
  selectedProduct = product;

  const images = [
    product.image1,
    product.image2,
    product.image3
  ].filter(Boolean);

  selectedImages = images;

  $("detailName").textContent = product.name;
  $("detailPrice").textContent = money(product.price);

  $("detailMainImage").src = images[0] || "";

  const thumbs = [
    $("detailThumb1"),
    $("detailThumb2"),
    $("detailThumb3")
  ];

  thumbs.forEach((img, index) => {
    const button = img.parentElement;
    const url = images[index];

    button.style.display = url ? "block" : "none";

    if (url) {
      img.src = url;
      button.classList.toggle("active", index === 0);
    }
  });

  const advantages = $("detailAdvantages");
  advantages.innerHTML = "";

  const items = Array.isArray(product.advantages)
    ? product.advantages
    : typeof product.advantages === "string"
      ? product.advantages.split("\n")
      : [];

  if (!items.length) {
    const li = document.createElement("li");
    li.textContent = "Afzalliklar tez orada qo'shiladi.";
    advantages.appendChild(li);
  } else {
    items.forEach(item => {
      const li = document.createElement("li");
      li.textContent = item;
      advantages.appendChild(li);
    });
  }

  show("productModal");
}

[0, 1, 2].forEach(index => {
  const button = document.querySelector(
    `.thumbnail[data-index="${index}"]`
  );

  button.addEventListener("click", () => {
    const image = selectedImages[index];
    if (!image) return;

    $("detailMainImage").src = image;

    document.querySelectorAll(".thumbnail").forEach(el => {
      el.classList.remove("active");
    });

    button.classList.add("active");
  });
});

$("closeProduct").addEventListener("click", () => hide("productModal"));

// ORDER
$("buyProductBtn").addEventListener("click", () => {
  if (!selectedProduct) return;

  $("orderProductName").textContent = selectedProduct.name;
  $("orderProductPrice").textContent = money(selectedProduct.price);

  hide("productModal");
  show("orderModal");
});

$("closeOrder").addEventListener("click", () => hide("orderModal"));

$("orderForm").addEventListener("submit", async event => {
  event.preventDefault();

  const button = event.submitter;
  button.disabled = true;
  message("orderStatus", "Buyurtma yuborilmoqda...");

  try {
    await adminAction("createOrder", {
      product_id: selectedProduct.id,
      product_name: selectedProduct.name,
      product_price: selectedProduct.price,
      customer_name: $("orderName").value.trim(),
      phone: $("orderPhone").value.trim(),
      telegram: $("orderTelegram").value.trim(),
      address: $("orderAddress").value.trim()
    });

    message("orderStatus", "Buyurtmangiz qabul qilindi!");
    $("orderForm").reset();

  } catch (error) {
    message("orderStatus", "Xatolik: " + error.message);
  } finally {
    button.disabled = false;
  }
});

// ADMIN LOGIN
$("adminOpen").addEventListener("click", () => show("loginModal"));
$("closeLogin").addEventListener("click", () => hide("loginModal"));
$("closeAdmin").addEventListener("click", () => hide("adminPanel"));

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  message("loginStatus", "Tekshirilmoqda...");

  try {
    const { data, error } = await supabase.functions.invoke(
      "super-endpoint",
      {
        body: {
          action: "login",
          name: $("adminName").value.trim(),
          code: $("adminCode").value
        }
      }
    );

    if (error) throw new Error(error.message);
    if (!data?.success) {
      throw new Error(data?.message || "SIZ ADMIN EMASSIZ!");
    }

    adminToken = data.token;
    sessionStorage.setItem("vortex_admin_token", adminToken);

    hide("loginModal");
    show("adminPanel");

    $("loginForm").reset();
    loadAdminData();

  } catch (error) {
    message("loginStatus", error.message);
  }
});

$("adminLogout").addEventListener("click", () => {
  adminToken = "";
  sessionStorage.removeItem("vortex_admin_token");
  hide("adminPanel");
});

// IMAGE CONVERSION
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      resolve(reader.result.split(",")[1]);
    };

    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ADD PRODUCT
$("addProductForm").addEventListener("submit", async event => {
  event.preventDefault();

  const button = event.submitter;
  button.disabled = true;

  message("addProductStatus", "Mahsulot qo'shilmoqda...");

  try {
    const files = [
      $("productImage1").files[0],
      $("productImage2").files[0],
      $("productImage3").files[0]
    ].filter(Boolean);

    if (files.length > 3) throw new Error("Maksimum 3 ta rasm.");

    const images = [];

    for (const file of files) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        throw new Error("Faqat JPG, PNG yoki WEBP rasmlar.");
      }

      if (file.size > 2 * 1024 * 1024) {
        throw new Error("Har bir rasm 2 MB dan kichik bo'lsin.");
      }

      images.push({
        type: file.type,
        data: await fileToBase64(file)
      });
    }

    const advantages = $("productAdvantages").value
      .split("\n")
      .map(x => x.trim())
      .filter(Boolean);

    await adminAction("addProduct", {
      name: $("productName").value.trim(),
      price: Number($("productPrice").value),
      images,
      advantages
    });

    message("addProductStatus", "Mahsulot qo'shildi!");
    $("addProductForm").reset();

    await loadProducts();
    await loadAdminProducts();

  } catch (error) {
    message("addProductStatus", "Xatolik: " + error.message);
  } finally {
    button.disabled = false;
  }
});

// ADMIN PRODUCTS
async function loadAdminProducts() {
  const box = $("adminProductsList");
  box.innerHTML = "";

  products.forEach(product => {
    const item = document.createElement("div");
    item.className = "admin-product";

    const name = document.createElement("strong");
    name.textContent = product.name + " — " + money(product.price);

    const button = document.createElement("button");
    button.textContent = "O'CHIRISH";

    button.addEventListener("click", async () => {
      if (!confirm("Mahsulotni o'chirasizmi?")) return;

      try {
        await adminAction("deleteProduct", {
          id: product.id
        });

        await loadProducts();
        await loadAdminProducts();

      } catch (error) {
        alert("Xatolik: " + error.message);
      }
    });

    item.append(name, button);
    box.appendChild(item);
  });
}

// ADMIN ORDERS
async function loadOrders() {
  const box = $("adminOrdersList");
  box.textContent = "Buyurtmalar yuklanmoqda...";

  try {
    const data = await adminAction("orders");

    box.innerHTML = "";

    if (!data.orders?.length) {
      box.textContent = "Hozircha buyurtmalar yo'q.";
      return;
    }

    data.orders.forEach(order => {
      const item = document.createElement("div");
      item.className = "admin-order";

      const details = document.createElement("p");
      details.textContent =
        "Mahsulot: " + order.product_name +
        "\nIsm: " + order.customer_name +
        "\nTelefon: " + order.phone +
        "\nTelegram: " + order.telegram +
        "\nManzil: " + order.address +
        "\nNarx: " + money(order.product_price);

      item.appendChild(details);
      box.appendChild(item);
    });

  } catch (error) {
    box.textContent = "Buyurtmalarni olishda xatolik: " + error.message;
  }
}

// ADMIN COMPLAINTS
async function loadComplaints() {
  const box = $("adminComplaintsList");
  box.textContent = "Yuklanmoqda...";

  try {
    const data = await adminAction("complaints");

    box.innerHTML = "";

    if (!data.complaints?.length) {
      box.textContent = "Murojaatlar yo'q.";
      return;
    }

    data.complaints.forEach(complaint => {
      const item = document.createElement("div");
      item.className = "admin-complaint";

      const p = document.createElement("p");
      p.textContent = complaint.name + ": " + complaint.message;

      item.appendChild(p);
      box.appendChild(item);
    });

  } catch (error) {
    box.textContent = error.message;
  }
}

async function loadAdminData() {
  await loadProducts();
  await loadAdminProducts();
  await loadOrders();
  await loadComplaints();
}

// CHAT
async function loadChat() {
  const box = $("chatMessages");

  const { data, error } = await supabase
    .from("chat")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) {
    box.textContent = "Chatni yuklashda xatolik.";
    return;
  }

  box.innerHTML = "";

  data.forEach(addChatMessage);
  box.scrollTop = box.scrollHeight;
}

function addChatMessage(item) {
  const box = $("chatMessages");
  const div = document.createElement("div");
  div.className = "chat-message";

  const name = document.createElement("strong");
  name.textContent = item.username + ": ";

  const text = document.createElement("span");
  text.textContent = item.message;

  div.append(name, text);
  box.appendChild(div);
}

$("chatForm").addEventListener("submit", async event => {
  event.preventDefault();

  const username = $("chatUsername").value.trim();
  const text = $("chatMessage").value.trim();

  if (!username || !text) return;

  const { error } = await supabase
    .from("chat")
    .insert({ username, message: text });

  if (error) {
    alert("Xabar yuborilmadi: " + error.message);
    return;
  }

  $("chatMessage").value = "";
  await loadChat();
});

supabase
  .channel("vortex-chat")
  .on(
    "postgres_changes",
    {
      event: "INSERT",
      schema: "public",
      table: "chat"
    },
    payload => {
      addChatMessage(payload.new);
      $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
    }
  )
  .subscribe();

// COMPLAINTS
$("complaintForm").addEventListener("submit", async event => {
  event.preventDefault();

  message("complaintStatus", "Yuborilmoqda...");

  const { error } = await supabase
    .from("complaints")
    .insert({
      name: $("complaintName").value.trim(),
      message: $("complaintMessage").value.trim()
    });

  if (error) {
    message("complaintStatus", "Xatolik: " + error.message);
    return;
  }

  $("complaintForm").reset();
  message("complaintStatus", "Murojaatingiz yuborildi!");
});

// START
loadProducts();
loadChat();
