const DB_URL = "https://restaurant-807d1-default-rtdb.firebaseio.com/";

const categories = {
    "Fast Food": ["Burgers", "Pizzas", "French Fries", "Sandwiches", "Noodle", "Manchurian", "Momos", "Pasta", "Tikka", "Dhosa"],
    "Traditional Food": ["Daal", "Rice", "Bread", "Palak Paneer", "Mater Paneer", "Mix Veg"],
    "Drinks": ["Water", "Tea", "Coffee", "Coldrink", "Lassi", "Sake"]
};

let menu = [];
let cart = [];
let orders = [];
let loggedCustomers = [];
let isStoreOnline = true;
let noticeAcknowledged = false;

function showToast(message, type = "success") {
    const toast = document.getElementById("toast-msg");
    if (!toast) return;
    toast.innerText = message;
    toast.className = `toast show ${type}`;
    setTimeout(() => {
        toast.className = "toast";
    }, 3500);
}

// Fetch Website ON/OFF Status
async function fetchStoreStatus() {
    try {
        const res = await fetch(`${DB_URL}/store_status.json`);
        const status = await res.json();
        if (status !== null) {
            isStoreOnline = status;
        }
        applyStoreStatusUI();
    } catch (e) {
        console.error("Failed to fetch status", e);
    }
}

async function toggleStoreStatus() {
    isStoreOnline = !isStoreOnline;
    try {
        await fetch(`${DB_URL}/store_status.json`, { method: 'PUT', body: JSON.stringify(isStoreOnline) });
        showToast(isStoreOnline ? "Website is now ONLINE!" : "Website is now OFFLINE!");
        applyStoreStatusUI();
    } catch (e) {
        showToast("Failed to update status!", "error");
    }
}

function applyStoreStatusUI() {
    const banner = document.getElementById('closed-banner');
    const orderBtn = document.getElementById('place-order-btn');
    const toggleBtn = document.getElementById('store-toggle-btn');

    if (banner) banner.style.display = isStoreOnline ? 'none' : 'block';

    if (orderBtn) {
        orderBtn.disabled = !isStoreOnline;
        orderBtn.innerText = isStoreOnline ? "Order Now" : "Store Offline 🚫";
    }

    if (toggleBtn) {
        toggleBtn.style.background = isStoreOnline ? '#2ecc71' : '#e74c3c';
        toggleBtn.innerText = isStoreOnline ? "Website is ONLINE 🟢" : "Website is OFFLINE 🔴";
    }
}

async function fetchMenu() {
    try {
        const res = await fetch(`${DB_URL}/menu.json`);
        const data = await res.json();
        if (data) {
            menu = Object.keys(data).map(key => data[key]).filter(item => item !== null);
        } else {
            menu = [];
        }
        renderMenu();
    } catch (err) {
        console.error("Menu load failed", err);
    }
}

async function fetchOrders() {
    try {
        const res = await fetch(`${DB_URL}/orders.json`);
        const data = await res.json();
        if (data) {
            orders = Object.keys(data).map(key => data[key]).filter(o => o !== null);
        } else {
            orders = [];
        }
        updateDotStatus();
    } catch (err) {
        console.error("Order load failed", err);
    }
}

async function recordCustomerLogin(name, phone) {
    const now = new Date();
    const loginTime = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
        " - " + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const customerKey = `${phone.trim()}_${name.trim().toLowerCase()}`.replace(/[.#$[\]]/g, '_');
    const record = {
        name: name.trim(),
        phone: phone.trim(),
        loginTime,
        timestamp: Date.now()
    };
    try {
        await fetch(`${DB_URL}/customer_logins/${customerKey}.json`, {
            method: 'PUT',
            body: JSON.stringify(record)
        });
    } catch (e) {
        console.error("Failed to save customer login", e);
    }
}

async function fetchLoggedCustomers() {
    try {
        const res = await fetch(`${DB_URL}/customer_logins.json`);
        const data = await res.json();
        if (data) {
            loggedCustomers = Object.keys(data)
                .map(k => data[k])
                .filter(c => c && c.name)
                .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        } else {
            loggedCustomers = [];
        }
    } catch (e) {
        console.error("Failed to fetch logged customers", e);
    }
}

function renderAdminLoggedCustomers() {
    const container = document.getElementById('admin-logged-customers');
    if (!container) return;

    if (loggedCustomers.length === 0) {
        container.innerHTML = "<p style='color:#777; font-size:0.85rem; margin-bottom:12px;'>Abhi kisi customer ne login nahi kiya hai.</p>";
        return;
    }

    container.innerHTML = loggedCustomers.map(c => `
        <div style="padding:10px 12px; margin-bottom:8px; background:#eef9f1; border-left:4px solid #2ecc71; border-radius:8px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div>
                <strong style="font-size:0.9rem;">👤 ${c.name}</strong>
                <span style="font-size:0.82rem; color:#444; margin-left:8px;">📞 ${c.phone}</span>
                <div style="font-size:0.75rem; color:#27ae60; font-weight:600; margin-top:2px;">Customer ne login kar liya hai</div>
            </div>
            <span style="font-size:0.75rem; color:#666;">🕒 ${c.loginTime || 'Just now'}</span>
        </div>
    `).join('');
}

function openNoticeFlow() {
    const noticeOverlay = document.getElementById('notice-overlay');
    const step1 = document.getElementById('notice-step-1');
    const step2 = document.getElementById('notice-step-2');
    const doneScreen = document.getElementById('notice-done-screen');
    const backBtn = document.getElementById('notice-back-btn');
    const titleEl = document.getElementById('notice-header-title');

    if (step1) step1.style.display = 'flex';
    if (step2) step2.style.display = 'none';
    if (doneScreen) doneScreen.style.display = 'none';
    if (backBtn) backBtn.style.visibility = 'hidden';
    if (titleEl) titleEl.innerText = "USER ACCOUNT";
    if (noticeOverlay) noticeOverlay.style.display = 'flex';
}

function nextNoticeStep() {
    const step1 = document.getElementById('notice-step-1');
    const step2 = document.getElementById('notice-step-2');
    const backBtn = document.getElementById('notice-back-btn');
    const titleEl = document.getElementById('notice-header-title');

    if (step1) step1.style.display = 'none';
    if (step2) step2.style.display = 'flex';
    if (backBtn) backBtn.style.visibility = 'visible';
    if (titleEl) titleEl.innerText = "Account Data";
}

function prevNoticeStep() {
    const step1 = document.getElementById('notice-step-1');
    const step2 = document.getElementById('notice-step-2');
    const backBtn = document.getElementById('notice-back-btn');
    const titleEl = document.getElementById('notice-header-title');

    if (step1) step1.style.display = 'flex';
    if (step2) step2.style.display = 'none';
    if (backBtn) backBtn.style.visibility = 'hidden';
    if (titleEl) titleEl.innerText = "USER ACCOUNT";
}

function finishNoticeFlow() {
    noticeAcknowledged = true;
    const step1 = document.getElementById('notice-step-1');
    const step2 = document.getElementById('notice-step-2');
    const doneScreen = document.getElementById('notice-done-screen');
    const backBtn = document.getElementById('notice-back-btn');
    const titleEl = document.getElementById('notice-header-title');
    const mainApp = document.getElementById('main-app');

    if (step1) step1.style.display = 'none';
    if (step2) step2.style.display = 'none';
    if (backBtn) backBtn.style.visibility = 'hidden';
    if (titleEl) titleEl.innerText = "";
    if (mainApp) mainApp.style.display = 'none';
    if (doneScreen) doneScreen.style.display = 'flex';
}

async function loginUser() {
    const nameEl = document.getElementById('cust-name');
    const phoneEl = document.getElementById('cust-phone');
    if (!nameEl || !phoneEl) return;

    const name = nameEl.value;
    const phone = phoneEl.value;

    if (name.trim() !== "" && phone.trim() !== "") {
        noticeAcknowledged = false;
        sessionStorage.setItem('shubhamUser', JSON.stringify({ name, phone }));
        await recordCustomerLogin(name, phone);
        checkLogin();
    } else {
        showToast("Please fill your Name and Phone Number!", "error");
    }
}

function openAdminFromLogin() {
    const gateOverlay = document.getElementById('username-gate-overlay');
    const inputEl = document.getElementById('ug-username-input');
    if (inputEl) inputEl.value = '';
    if (gateOverlay) gateOverlay.style.display = 'flex';
}

function closeUsernameGate() {
    const gateOverlay = document.getElementById('username-gate-overlay');
    if (gateOverlay) gateOverlay.style.display = 'none';
}

function verifyAdminUsername() {
    const inputEl = document.getElementById('ug-username-input');
    const entered = inputEl ? inputEl.value.trim() : '';

    if (entered === 'alwayssachin') {
        const gateOverlay = document.getElementById('username-gate-overlay');
        const loginOverlay = document.getElementById('login-overlay');
        const noticeOverlay = document.getElementById('notice-overlay');
        const mainApp = document.getElementById('main-app');
        if (gateOverlay) gateOverlay.style.display = 'none';
        if (loginOverlay) loginOverlay.style.display = 'none';
        if (noticeOverlay) noticeOverlay.style.display = 'none';
        if (mainApp) mainApp.style.display = 'block';
        showSection('admin');
    } else {
        showToast("Invalid username!", "error");
    }
}

function checkLogin() {
    try {
        localStorage.removeItem('shubhamUser');
        const loginOverlay = document.getElementById('login-overlay');
        const noticeOverlay = document.getElementById('notice-overlay');
        const mainApp = document.getElementById('main-app');
        const welcomeMsg = document.getElementById('welcome-msg');

        const userRaw = sessionStorage.getItem('shubhamUser');
        if (!userRaw) {
            if (loginOverlay) loginOverlay.style.display = 'flex';
            if (noticeOverlay) noticeOverlay.style.display = 'none';
            if (mainApp) mainApp.style.display = 'none';
            return;
        }

        const user = JSON.parse(userRaw);
        if (user && user.name) {
            if (loginOverlay) loginOverlay.style.display = 'none';
            if (welcomeMsg) {
                welcomeMsg.innerHTML = `Hi, <strong>${user.name}</strong> <button onclick="openProfileModal()" title="Edit Info" style="background:none; border:none; cursor:pointer; font-size:0.9rem;">✏️</button>`;
            }
            if (!noticeAcknowledged) {
                if (mainApp) mainApp.style.display = 'none';
                openNoticeFlow();
            } else {
                if (noticeOverlay) noticeOverlay.style.display = 'none';
                if (mainApp) mainApp.style.display = 'none';
            }
        }
    } catch (e) {
        console.error("Login Parse Error", e);
        sessionStorage.removeItem('shubhamUser');
    }
}

function openProfileModal() {
    const userRaw = sessionStorage.getItem('shubhamUser');
    if (!userRaw) return;
    const user = JSON.parse(userRaw);

    document.getElementById('edit-cust-name').value = user.name || '';
    document.getElementById('edit-cust-phone').value = user.phone || '';
    document.getElementById('profile-overlay').style.display = 'flex';
}

function closeProfileModal() {
    document.getElementById('profile-overlay').style.display = 'none';
}

async function saveProfileChanges() {
    const name = document.getElementById('edit-cust-name').value.trim();
    const phone = document.getElementById('edit-cust-phone').value.trim();

    if (!name || !phone) {
        return showToast("Name and Phone cannot be empty!", "error");
    }

    sessionStorage.setItem('shubhamUser', JSON.stringify({ name, phone }));
    await recordCustomerLogin(name, phone);
    closeProfileModal();
    showToast("Profile Updated Successfully!");
    checkLogin();
}

function renderMenu(itemsToDisplay = menu) {
    const grid = document.getElementById('menu-grid');
    if (!grid) return;
    if (itemsToDisplay.length === 0) {
        grid.innerHTML = "<p style='text-align:center; width:100%; color:#777;'>No items available.</p>";
        return;
    }
    grid.innerHTML = itemsToDisplay.map(item => {
        if (!item) return '';
        return `
            <div class="food-card">
                <img src="${item.image || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400'}">
                <div style="padding:10px; text-align:center;">
                    <h5 style="margin:0; font-size:0.9rem; font-weight:600;">${item.name || 'Item'}</h5>
                    ${item.desc ? `<p style="font-size:0.7rem; color:#777; margin:3px 0; min-height:24px;">${item.desc}</p>` : ''}
                    <p style="color:var(--accent); font-weight:bold; margin:4px 0;">₹${item.price || 0}</p>
                    <button onclick="addToCart(${item.id})" ${!isStoreOnline ? 'disabled' : ''} style="width:100%; padding:6px; border-radius:20px; border:none; background:var(--dark); color:white; cursor:pointer; font-weight:600; font-size:0.8rem;">Add</button>
                </div>
            </div>
        `;
    }).join('');
}

function filterByMainCat(mainCat) {
    const bar = document.getElementById('sub-category-bar');
    if (bar && categories[mainCat]) {
        bar.innerHTML = categories[mainCat].map(sub => `<button class="sub-btn" onclick="filterBySub('${sub}')">${sub}</button>`).join('');
    }
    renderMenu(menu.filter(item => item && item.mainCategory === mainCat));
}

function filterBySub(sub) {
    renderMenu(menu.filter(item => item && item.subCategory === sub));
}

function addToCart(id) {
    if (!isStoreOnline) {
        return showToast("Store is currently offline!", "error");
    }
    const item = menu.find(m => m && m.id === id);
    if (item) {
        cart.push(item);
        updateCartUI();
        showToast(`${item.name} added to cart!`);
    }
}

function updateCartUI() {
    const list = document.getElementById('cart-items');
    if (!list) return;
    let total = 0;
    list.innerHTML = cart.map((it, idx) => {
        if (!it) return '';
        total += parseInt(it.price || 0);
        return `<div style="display:flex; justify-content:space-between; font-size:0.85rem; margin-bottom:8px; background:#f9f9f9; padding:6px 10px; border-radius:6px;">
            <span>${it.name}</span>
            <span>₹${it.price} <button onclick="cart.splice(${idx},1); updateCartUI();" style="color:#e74c3c; border:none; background:none; cursor:pointer; font-weight:bold; margin-left:5px;">×</button></span>
        </div>`;
    }).join('');
    const totalEl = document.getElementById('grand-total');
    if (totalEl) totalEl.innerText = total;
}

async function placeOrder() {
    if (!isStoreOnline) return showToast("Store is offline right now!", "error");
    if (cart.length === 0) return showToast("Please add items to cart first!", "error");

    const modeEl = document.querySelector('input[name="orderMode"]:checked');
    const mode = modeEl ? modeEl.value : "Dine-in";
    const noteEl = document.getElementById('order-note');
    const note = noteEl ? noteEl.value : "";
    const user = JSON.parse(sessionStorage.getItem('shubhamUser'));
    const id = Date.now();

    const generatedOtp = Math.floor(1000 + Math.random() * 9000);
    const now = new Date();
    const orderTime = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
        " - " + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const order = {
        id,
        customer: user.name,
        phone: user.phone,
        items: cart.map(i => i.name).join(', '),
        total: document.getElementById('grand-total').innerText,
        mode,
        note: note.trim() || "No instruction",
        status: 'Preparing',
        otp: generatedOtp,
        dateTime: orderTime
    };

    try {
        await fetch(`${DB_URL}/orders/${id}.json`, { method: 'PUT', body: JSON.stringify(order) });
        showToast(`🎉 Order Placed! Pickup OTP: ${generatedOtp}`);
        cart = [];
        if (noteEl) noteEl.value = "";
        updateCartUI();
        fetchOrders();
    } catch (e) {
        showToast("Failed to place order. Try again!", "error");
    }
}

async function showSection(s) {
    const homeSec = document.getElementById('home-section');
    const adminSec = document.getElementById('admin-section');
    const userSec = document.getElementById('user-orders-section');

    if (homeSec) homeSec.style.display = (s === 'home' ? 'block' : 'none');
    if (adminSec) adminSec.style.display = (s === 'admin' ? 'block' : 'none');
    if (userSec) userSec.style.display = 'none';

    if (s === 'admin') {
        await fetchStoreStatus();
        await fetchMenu();
        await fetchOrders();
        await fetchLoggedCustomers();
        switchAdminTab('products');
    }
}

async function switchAdminTab(tab) {
    const prodTab = document.getElementById('admin-products-tab');
    const orderTab = document.getElementById('admin-orders-tab');
    const btnProd = document.getElementById('tab-btn-products');
    const btnOrder = document.getElementById('tab-btn-orders');

    if (tab === 'products') {
        if (prodTab) prodTab.style.display = 'block';
        if (orderTab) orderTab.style.display = 'none';
        if (btnProd) btnProd.className = 'tab-btn active';
        if (btnOrder) btnOrder.className = 'tab-btn';
        renderAdminProducts();
    } else {
        if (prodTab) prodTab.style.display = 'none';
        if (orderTab) orderTab.style.display = 'block';
        if (btnProd) btnProd.className = 'tab-btn';
        if (btnOrder) btnOrder.className = 'tab-btn active';
        await fetchLoggedCustomers();
        renderAdminLoggedCustomers();
        renderAdminOrders();
    }
}

async function showMyOrders() {
    await fetchOrders();
    const homeSec = document.getElementById('home-section');
    const adminSec = document.getElementById('admin-section');
    const userSec = document.getElementById('user-orders-section');

    if (homeSec) homeSec.style.display = 'none';
    if (adminSec) adminSec.style.display = 'none';
    if (userSec) userSec.style.display = 'block';

    const user = JSON.parse(sessionStorage.getItem('shubhamUser'));
    const myOrders = orders.filter(o => o && o.customer === user.name && o.phone === user.phone).reverse();

    const orderList = document.getElementById('my-orders-list');
    if (orderList) {
        orderList.innerHTML = myOrders.length ? myOrders.map(o => `
            <div style="padding:15px; border-bottom:1px solid #eee; margin-bottom:12px; background:#fff; border-radius:12px; box-shadow:0 3px 10px rgba(0,0,0,0.05);">
                <div style="display:flex; justify-content:space-between; font-size:0.78rem; color:#888; margin-bottom:6px;">
                    <span>🕒 ${o.dateTime || 'Recently'}</span>
                    <span>Mode: ${o.mode || 'Dine-in'}</span>
                </div>
                <strong style="font-size:0.95rem;">${o.items}</strong><br>
                <div style="margin-top:6px; font-size:0.85rem;">
                    <strong>Total:</strong> ₹${o.total} |
                    <strong>Status:</strong> <span style="color:${o.status === 'Completed' ? 'var(--dark)' : (o.status === 'Ready' ? 'var(--success)' : '#ff9f43')}; font-weight:bold;">${o.status === 'Completed' ? 'Completed ✅' : (o.status === 'Ready' ? 'Food is Ready! 🍲' : 'Preparing... ⏳')}</span>
                </div>
                <div style="margin-top:8px; background:#fff8ed; padding:6px 12px; border-radius:6px; display:inline-block; border:1px dashed #ff9f43; color:#d35400; font-size:0.85rem; font-weight:600;">
                    🔑 Pickup OTP: ${o.otp || 'N/A'}
                </div>
            </div>
        `).join('') : "<p style='color:#777;'>No orders found.</p>";
    }
}

function updateDotStatus() {
    try {
        const userRaw = sessionStorage.getItem('shubhamUser');
        if (!userRaw) return;
        const user = JSON.parse(userRaw);
        const dot = document.getElementById('status-dot');
        if (!user || !dot) return;

        const myOrders = orders.filter(o => o && o.customer === user.name && o.phone === user.phone);
        const isReady = myOrders.some(o => o && o.status === 'Ready');
        const isPreparing = myOrders.some(o => o && o.status === 'Preparing');

        if (isReady) {
            dot.className = "dot completed";
        } else if (isPreparing) {
            dot.className = "dot preparing";
        } else {
            dot.className = "dot";
        }
    } catch (e) {
        console.error(e);
    }
}

async function updateAdminSubOptions() {
    const mainEl = document.getElementById('main-cat-select');
    const subEl = document.getElementById('sub-cat-select');
    if (mainEl && subEl && categories[mainEl.value]) {
        subEl.innerHTML = categories[mainEl.value].map(s => `<option value="${s}">${s}</option>`).join('');
    }
}

async function saveNewItem() {
    const idEl = document.getElementById('edit-food-id');
    const name = document.getElementById('food-name').value;
    const price = document.getElementById('food-price').value;
    const desc = document.getElementById('food-desc').value;
    const mainCat = document.getElementById('main-cat-select').value;
    const subCat = document.getElementById('sub-cat-select').value;
    const imgFile = document.getElementById('food-img').files[0];

    if (!name || !price || !mainCat) {
        return showToast("Please fill Name, Price & Category!", "error");
    }

    const editId = idEl.value;

    if (editId) {
        const existingItem = menu.find(m => m && m.id == editId);
        let image = existingItem ? existingItem.image : '';

        if (imgFile) {
            const reader = new FileReader();
            reader.onload = async (e) => {
                image = e.target.result;
                await updateProductInDB(editId, name, price, desc, mainCat, subCat, image);
            };
            reader.readAsDataURL(imgFile);
        } else {
            await updateProductInDB(editId, name, price, desc, mainCat, subCat, image);
        }
    } else {
        if (!imgFile) {
            return showToast("Please select an image for new item!", "error");
        }
        const reader = new FileReader();
        reader.onload = async (e) => {
            const id = Date.now();
            await fetch(`${DB_URL}/menu/${id}.json`, {
                method: 'PUT',
                body: JSON.stringify({ id, name, price, desc, mainCategory: mainCat, subCategory: subCat, image: e.target.result, available: true })
            });
            showToast("Product Added Successfully!");
            resetProductForm();
            fetchMenu().then(() => renderAdminProducts());
        };
        reader.readAsDataURL(imgFile);
    }
}

async function updateProductInDB(id, name, price, desc, mainCat, subCat, image) {
    await fetch(`${DB_URL}/menu/${id}.json`, {
        method: 'PUT',
        body: JSON.stringify({ id: parseInt(id), name, price, desc, mainCategory: mainCat, subCategory: subCat, image, available: true })
    });
    showToast("Product Updated Successfully!");
    resetProductForm();
    fetchMenu().then(() => renderAdminProducts());
}

function resetProductForm() {
    document.getElementById('edit-food-id').value = '';
    document.getElementById('food-name').value = '';
    document.getElementById('food-price').value = '';
    document.getElementById('food-desc').value = '';
    document.getElementById('main-cat-select').value = '';
    document.getElementById('sub-cat-select').innerHTML = '';
    document.getElementById('food-img').value = '';
    document.getElementById('product-form-title').innerText = "Product Details";
    document.getElementById('save-item-btn').innerText = "Upload Item";
    document.getElementById('cancel-edit-btn').style.display = 'none';
}

function startEditItem(id) {
    const item = menu.find(m => m && m.id == id);
    if (!item) return;

    document.getElementById('edit-food-id').value = item.id;
    document.getElementById('food-name').value = item.name;
    document.getElementById('food-price').value = item.price;
    document.getElementById('food-desc').value = item.desc || '';
    document.getElementById('main-cat-select').value = item.mainCategory || '';

    updateAdminSubOptions();
    setTimeout(() => {
        document.getElementById('sub-cat-select').value = item.subCategory || '';
    }, 50);

    document.getElementById('product-form-title').innerText = "Edit Product";
    document.getElementById('save-item-btn').innerText = "Update Item";
    document.getElementById('cancel-edit-btn').style.display = 'inline-block';
}

function renderAdminProducts() {
    const menuList = document.getElementById('admin-menu-list');
    if (menuList) {
        menuList.innerHTML = menu.map(m => {
            if (!m) return '';
            return `
                <div class="admin-prod-item">
                    <img src="${m.image || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400'}" class="admin-prod-img">
                    <div style="flex:1;">
                        <strong style="font-size:0.95rem;">${m.name}</strong> - <span style="color:var(--accent); font-weight:bold;">₹${m.price}</span>
                        ${m.desc ? `<br><small style="color:#666;">${m.desc}</small>` : ''}
                        <br><small style="color:#aaa;">${m.mainCategory || ''} > ${m.subCategory || ''}</small>
                    </div>
                    <div style="display:flex; gap:5px;">
                        <button onclick="startEditItem(${m.id})" class="btn-sm btn-edit">Edit</button>
                        <button onclick="deleteItem(${m.id})" class="btn-sm btn-del">Del</button>
                    </div>
                </div>
            `;
        }).join('');
    }
}

function renderAdminOrders() {
    const orderList = document.getElementById('admin-orders');
    if (!orderList) return;

    if (orders.length === 0) {
        orderList.innerHTML = "<p style='color:#777;'>No orders available.</p>";
        return;
    }

    orderList.innerHTML = orders.map(o => {
        if (!o) return '';
        const isCompleted = o.status === 'Completed';
        const isReady = o.status === 'Ready';

        return `
            <div class="admin-order-card" style="padding:12px; margin-bottom:10px; border-bottom:1px solid #eee;">
                <div style="display:flex; justify-content:space-between; border-bottom:1px solid #eee; padding-bottom:6px; margin-bottom:8px; flex-wrap:wrap;">
                    <strong>👤 ${o.customer} (${o.phone})</strong>
                    <span style="font-size:0.75rem; color:#888;">🕒 ${o.dateTime || 'N/A'}</span>
                </div>
                <div style="font-size:0.85rem; margin-bottom:4px;"><strong>Items:</strong> ${o.items}</div>
                <div style="font-size:0.85rem; margin-bottom:4px;"><strong>Mode:</strong> ${o.mode || 'Dine-in'}</div>
                <div style="font-size:0.85rem; color:#e74c3c; font-weight:600; margin-bottom:4px;">Note: ${o.note || 'None'}</div>
                <div style="font-size:0.85rem; margin-bottom:6px;"><strong>Total:</strong> ₹${o.total}</div>
                <div style="font-size:0.85rem;">
                    <strong>Status:</strong>
                    <span style="font-weight:bold; color:${isCompleted ? 'var(--dark)' : (isReady ? 'var(--success)' : '#ff9f43')};">
                        ${isCompleted ? 'Completed ✅' : (isReady ? 'Ready for Pickup 🍳' : 'Preparing... ⏳')}
                    </span>
                </div>

                <div style="margin-top:10px; padding-top:8px; border-top:1px dashed #ccc;">
                    ${isCompleted ?
                        '<span style="color:var(--dark); font-weight:bold; font-size:0.85rem;">Order Handed Over ✅</span>' :
                        `
                        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
                            ${!isReady ?
                                `<button onclick="markOrderReady(${o.id})" class="btn-sm btn-ready">👨‍🍳 Mark Order Ready</button>` :
                                '<span style="color:var(--success); font-weight:600; font-size:0.85rem;">Food Ready! Enter OTP to confirm pickup</span>'
                            }

                            <div style="display:flex; align-items:center; gap:5px; margin-top:4px;">
                                <input type="number" id="otp-input-${o.id}" placeholder="Enter OTP" style="width:90px; padding:6px; border-radius:6px; border:1px solid #ccc; font-size:0.8rem;">
                                <button onclick="confirmOrder(${o.id}, '${o.otp}')" class="btn-sm btn-verify">Verify OTP & Complete</button>
                            </div>
                        </div>
                        `
                    }
                </div>
            </div>
        `;
    }).reverse().join('');
}

async function markOrderReady(id) {
    await fetch(`${DB_URL}/orders/${id}/status.json`, { method: 'PUT', body: JSON.stringify("Ready") });
    showToast("Order marked as Ready!");
    await fetchOrders();
    renderAdminOrders();
}

async function confirmOrder(id, correctOtp) {
    const inputEl = document.getElementById(`otp-input-${id}`);
    const enteredOtp = inputEl ? inputEl.value.trim() : "";

    if (!enteredOtp) {
        return showToast("Please enter customer OTP!", "error");
    }

    if (String(enteredOtp) !== String(correctOtp)) {
        return showToast("❌ Incorrect OTP!", "error");
    }

    await fetch(`${DB_URL}/orders/${id}/status.json`, { method: 'PUT', body: JSON.stringify("Completed") });
    showToast("✅ OTP Verified! Order completed.");
    await fetchOrders();
    renderAdminOrders();
}

async function deleteItem(id) {
    if (confirm("Are you sure you want to delete this item?")) {
        await fetch(`${DB_URL}/menu/${id}.json`, { method: 'DELETE' });
        showToast("Item deleted!");
        fetchMenu().then(() => renderAdminProducts());
    }
}

// App Init
checkLogin();
