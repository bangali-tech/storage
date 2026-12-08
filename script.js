// =====================================================
// Bangali Tech - script.js (গুগল লগ ইন + অ্যাড টু কার্ট)
// এই একই ফাইল সব রিপোজিটরিতে (home, laptops, monitors, cart...) বসাতে হবে
// =====================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyClKCk_oy7Xdh22SUD0HaGl6eC1l8xV5x4",
    authDomain: "bangali-tech.firebaseapp.com",
    projectId: "bangali-tech",
    storageBucket: "bangali-tech.firebasestorage.app",
    messagingSenderId: "517817211225",
    appId: "1:517817211225:web:8511bb68f3ba5fec0d9448"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

const authArea = document.getElementById("auth-area");
let currentUser = null;


// ---------- ছোট স্টাইল (কার্ট ব্যাজ + টোস্ট মেসেজ) ----------
const injected = document.createElement("style");
injected.textContent = `
.cart-count {
    display: inline-block;
    min-width: 20px;
    padding: 0 6px;
    margin-left: 4px;
    background: #28a9ff;
    color: #ffffff;
    border-radius: 10px;
    font-size: 12px;
    font-weight: 700;
    text-align: center;
    line-height: 20px;
}
.bt-toast {
    position: fixed;
    left: 50%;
    bottom: 30px;
    transform: translateX(-50%) translateY(20px);
    background: #10182d;
    color: #ffffff;
    padding: 12px 22px;
    border-radius: 8px;
    font-family: 'Hind Siliguri', sans-serif;
    font-size: 15px;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3);
    opacity: 0;
    transition: 0.3s;
    z-index: 9999;
    pointer-events: none;
}
.bt-toast.show {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
}
`;
document.head.appendChild(injected);

let toastTimer = null;
function showToast(msg) {
    let t = document.querySelector(".bt-toast");
    if (!t) {
        t = document.createElement("div");
        t.className = "bt-toast";
        document.body.appendChild(t);
    }
    t.textContent = msg;
    // এক ফ্রেম পরে class বসাই যাতে অ্যানিমেশন চলে
    requestAnimationFrame(() => t.classList.add("show"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}

function esc(str) {
    return String(str ?? "").replace(/[&<>"']/g, (c) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
}

function taka(n) {
    return "৳ " + Number(n || 0).toLocaleString("en-US");
}


// ---------- লগ ইন / লগ আউট ----------
function showLoggedOut() {
    if (!authArea) return;
    authArea.innerHTML = `
        <button class="auth-btn" id="login-btn">
            <span class="g-icon">G</span> গুগল দিয়ে সাইন ইন
        </button>
    `;
    document.getElementById("login-btn").addEventListener("click", login);
}

function showLoggedIn(user) {
    if (!authArea) return;
    const name = esc((user.displayName || "ইউজার").split(" ")[0]);
    const photo = esc(user.photoURL || "");
    authArea.innerHTML = `
        <div class="user-box">
            ${photo ? `<img class="user-photo" src="${photo}" alt="" referrerpolicy="no-referrer">` : ""}
            <span class="user-name">${name}</span>
            <button class="auth-btn logout" id="logout-btn">লগ আউট</button>
        </div>
    `;
    document.getElementById("logout-btn").addEventListener("click", logout);
}

async function login() {
    try {
        const result = await signInWithPopup(auth, provider);
        currentUser = result.user;
        return true;
    } catch (error) {
        if (error.code !== "auth/popup-closed-by-user" &&
            error.code !== "auth/cancelled-popup-request") {
            alert("সাইন ইন করা যায়নি: " + error.code);
            console.error(error);
        }
        return false;
    }
}

async function logout() {
    try {
        await signOut(auth);
    } catch (error) {
        console.error(error);
    }
}


// ---------- কার্ট (প্রতিটা ইউজারের কার্ট আলাদা) ----------
function cartKey() {
    return currentUser ? "bt_cart_" + currentUser.uid : null;
}

function getCart() {
    const key = cartKey();
    if (!key) return [];
    try {
        return JSON.parse(localStorage.getItem(key)) || [];
    } catch (e) {
        return [];
    }
}

function saveCart(items) {
    const key = cartKey();
    if (!key) return;
    try {
        localStorage.setItem(key, JSON.stringify(items));
    } catch (e) {
        console.error(e);
    }
    updateBadge();
    renderCartPage();
}

function updateBadge() {
    const el = document.getElementById("cart-count");
    if (!el) return;
    el.textContent = getCart().reduce((sum, i) => sum + i.qty, 0);
}

function addToCart(item) {
    const items = getCart();
    const found = items.find((i) => i.id === item.id);
    if (found) {
        found.qty += 1;
    } else {
        items.push({ ...item, qty: 1 });
    }
    saveCart(items);
}

// যেকোনো "add-to-cart-btn" বাটনে ক্লিক করলেই কার্টে যোগ হবে
document.addEventListener("click", async (e) => {
    const btn = e.target.closest(".add-to-cart-btn");
    if (!btn) return;
    e.preventDefault();

    if (!currentUser) {
        showToast("কার্টে যোগ করতে আগে সাইন ইন করুন");
        const ok = await login();
        if (!ok) return;
    }

    const d = btn.dataset;
    addToCart({
        id: d.id || d.name,
        name: d.name || "প্রোডাক্ট",
        price: Number(d.price) || 0,
        image: d.image || "",
        url: d.url || location.href
    });
    showToast("✓ কার্টে যোগ হয়েছে");
});


// ---------- কার্ট পেজ (শুধু যে পেজে #cart-root আছে সেখানে চলবে) ----------
function renderCartPage() {
    const root = document.getElementById("cart-root");
    if (!root) return;

    if (!currentUser) {
        root.innerHTML = `
            <div class="cart-empty">
                <p>কার্ট দেখতে আগে সাইন ইন করুন।</p>
                <button class="cart-login-btn" id="cart-login">গুগল দিয়ে সাইন ইন</button>
            </div>
        `;
        document.getElementById("cart-login").addEventListener("click", login);
        return;
    }

    const items = getCart();

    if (items.length === 0) {
        root.innerHTML = `
            <div class="cart-empty">
                <p>আপনার কার্ট খালি।</p>
                <a class="cart-shop-btn" href="https://bangali-tech.github.io/#products">প্রোডাক্ট দেখুন</a>
            </div>
        `;
        return;
    }

    const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);

    root.innerHTML = `
        <div class="cart-list">
            ${items.map((i) => `
                <div class="cart-item" data-id="${esc(i.id)}">
                    ${i.image ? `<img class="cart-img" src="${esc(i.image)}" alt="">` : `<div class="cart-img placeholder">📦</div>`}
                    <div class="cart-info">
                        <a class="cart-name" href="${esc(i.url)}">${esc(i.name)}</a>
                        <div class="cart-price">${taka(i.price)}</div>
                    </div>
                    <div class="cart-qty">
                        <button class="qty-btn" data-act="dec">−</button>
                        <span>${i.qty}</span>
                        <button class="qty-btn" data-act="inc">+</button>
                    </div>
                    <div class="cart-line">${taka(i.price * i.qty)}</div>
                    <button class="cart-remove" data-act="remove" aria-label="বাদ দিন">✕</button>
                </div>
            `).join("")}
        </div>
        <div class="cart-summary">
            <div class="cart-total"><span>মোট</span><strong>${taka(total)}</strong></div>
            <button class="cart-order-btn" data-act="order">অর্ডার করুন</button>
        </div>
    `;
}

const cartRoot = document.getElementById("cart-root");
if (cartRoot) {
    cartRoot.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-act]");
        if (!btn) return;
        const act = btn.dataset.act;

        if (act === "order") {
            showToast("অর্ডার সিস্টেম খুব শীঘ্রই আসছে");
            return;
        }

        const row = btn.closest(".cart-item");
        if (!row) return;
        const id = row.dataset.id;
        let items = getCart();
        const item = items.find((i) => i.id === id);
        if (!item) return;

        if (act === "inc") item.qty += 1;
        if (act === "dec") item.qty = Math.max(1, item.qty - 1);
        if (act === "remove") items = items.filter((i) => i.id !== id);

        saveCart(items);
    });
}

// অন্য ট্যাবে কার্ট বদলালে এখানেও আপডেট হবে
window.addEventListener("storage", () => {
    updateBadge();
    renderCartPage();
});


// ---------- লগ ইন স্ট্যাটাস বদলালে সব আপডেট ----------
onAuthStateChanged(auth, (user) => {
    currentUser = user;
    if (user) {
        showLoggedIn(user);
    } else {
        showLoggedOut();
    }
    updateBadge();
    renderCartPage();
});
