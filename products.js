// =====================================================
// Bangali Tech - ক্যাটাগরি পেজের প্রোডাক্ট লোডার (products.js)
// অ্যাডমিন পেজ থেকে যোগ করা প্রোডাক্ট এখানে নিজে থেকে দেখাবে
// =====================================================

import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, getDocs, query, where, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyClKCk_oy7Xdh22SUD0HaGl6eC1l8xV5x4",
    authDomain: "bangali-tech.firebaseapp.com",
    projectId: "bangali-tech",
    storageBucket: "bangali-tech.firebasestorage.app",
    messagingSenderId: "517817211225",
    appId: "1:517817211225:web:8511bb68f3ba5fec0d9448"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);

const category = document.body.dataset.category;
const mode = document.body.dataset.mode || "category"; // category | latest | hot
document.getElementById("cat-title").textContent = document.body.dataset.title || "";

const grid = document.getElementById("product-grid");
const search = document.getElementById("search");
const modal = document.getElementById("modal");
const modalContent = document.getElementById("modal-content");

let products = [];

function esc(str) {
    return String(str ?? "").replace(/[&<>"']/g, (c) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
}
function taka(n) { return "৳ " + Number(n || 0).toLocaleString("en-US"); }
function priceHtml(pr) {
    const old = Number(pr.oldPrice) || 0;
    if (old > pr.price) {
        const off = Math.round(((old - pr.price) / old) * 100);
        return `<div class="p-price">${taka(pr.price)} <span class="p-old">${taka(old)}</span> <span class="p-off">-${off}%</span></div>`;
    }
    return `<div class="p-price">${taka(pr.price)}</div>`;
}
function img(url, w) {
    return url && url.includes("/upload/") ? url.replace("/upload/", `/upload/w_${w},q_auto,f_auto/`) : (url || "");
}

async function load() {
    try {
        let q;
        if (mode === "latest") q = query(collection(db, "products"), orderBy("createdAt", "desc"), limit(40));
        else if (mode === "hot") q = query(collection(db, "products"), where("hotDeal", "==", true));
        else q = query(collection(db, "products"), where("category", "==", category));
        const snap = await getDocs(q);
        products = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        products.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        render();
    } catch (e) {
        console.error(e);
        grid.innerHTML = `<p class="state-msg">প্রোডাক্ট লোড করা যায়নি। একটু পরে আবার চেষ্টা করুন।</p>`;
    }
}

function render() {
    const term = search.value.trim().toLowerCase();
    const shown = products.filter((p) => (p.name || "").toLowerCase().includes(term));

    if (!shown.length) {
        grid.innerHTML = `<p class="state-msg">${products.length ? "কিছু পাওয়া যায়নি।" : mode === "hot" ? "এখনো কোনো হট ডিল নেই। শীঘ্রই আসছে!" : "এখানে এখনো কোনো প্রোডাক্ট নেই। শীঘ্রই আসছে!"}</p>`;
        return;
    }

    grid.innerHTML = shown.map((p) => {
        const inStock = (p.stock ?? 0) > 0;
        const first = p.images && p.images[0];
        return `
        <div class="p-card" data-open="${esc(p.id)}">
            <img class="p-img" src="${esc(img(first, 500))}" alt="${esc(p.name)}" loading="lazy">
            <div class="p-body">
                <div class="p-name">${esc(p.name)}</div>
                ${priceHtml(p)}
                <div class="p-stock ${inStock ? "in" : "out"}">${inStock ? "✓ স্টকে আছে" : "স্টক শেষ"}</div>
                ${inStock ? `<button class="p-btn add-to-cart-btn"
                        data-id="${esc(p.id)}"
                        data-name="${esc(p.name)}"
                        data-price="${Number(p.price) || 0}"
                        data-image="${esc(img(first, 300))}"
                        data-url="${esc(location.href.split("#")[0])}">🛒 অ্যাড টু কার্ট</button>`
                    : `<button class="p-btn" disabled>স্টক শেষ</button>`}
            </div>
        </div>`;
    }).join("");
}

// কার্ডে ক্লিক করলে ডিটেইলস পপআপ (বাটনে ক্লিক করলে নয়)
grid.addEventListener("click", (e) => {
    if (e.target.closest(".p-btn")) return;
    const card = e.target.closest("[data-open]");
    if (card) openModal(card.dataset.open);
});

function openModal(id) {
    const p = products.find((x) => x.id === id);
    if (!p) return;
    const imgs = p.images || [];
    const inStock = (p.stock ?? 0) > 0;

    modalContent.innerHTML = `
        <div class="m-grid">
            <div>
                <img class="m-main" id="m-main" src="${esc(img(imgs[0], 800))}" alt="${esc(p.name)}">
                ${imgs.length > 1 ? `<div class="m-thumbs">${imgs.map((u, i) =>
                    `<img src="${esc(img(u, 120))}" data-full="${esc(img(u, 800))}" class="${i === 0 ? "active" : ""}" alt="">`).join("")}</div>` : ""}
            </div>
            <div class="m-info">
                <h3>${esc(p.name)}</h3>
                ${priceHtml(p)}
                <div class="p-stock ${inStock ? "in" : "out"}">${inStock ? "✓ স্টকে আছে" : "স্টক শেষ"}</div>
                ${p.description ? `<div class="m-desc">${esc(p.description)}</div>` : ""}
                ${(p.specs || []).length ? `<ul class="m-specs">${p.specs.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
                ${inStock ? `<button class="p-btn add-to-cart-btn"
                        data-id="${esc(p.id)}"
                        data-name="${esc(p.name)}"
                        data-price="${Number(p.price) || 0}"
                        data-image="${esc(img(imgs[0], 300))}"
                        data-url="${esc(location.href.split("#")[0])}">🛒 অ্যাড টু কার্ট</button>`
                    : `<button class="p-btn" disabled>স্টক শেষ</button>`}
            </div>
        </div>`;

    modalContent.querySelectorAll(".m-thumbs img").forEach((t) =>
        t.addEventListener("click", () => {
            document.getElementById("m-main").src = t.dataset.full;
            modalContent.querySelectorAll(".m-thumbs img").forEach((x) => x.classList.remove("active"));
            t.classList.add("active");
        }));

    modal.classList.remove("hidden");
}

function closeModal() { modal.classList.add("hidden"); }
document.getElementById("modal-close").addEventListener("click", closeModal);
modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

search.addEventListener("input", render);
load();
