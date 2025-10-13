import React, { useState, useEffect, useRef } from "react";
import "./App.css";

const DEMO_USERS = [
  { username: "admin", password: "admin123", role: "admin" },
  { username: "Glydel", password: "Tubis", role: "cashier" },
];

const DEMO_PRODUCTS = [
  { barcode: "10010001", name: "Vape Juice - Grape", price: 250, stock: 30 },
  { barcode: "10010002", name: "Vape Juice - Mint", price: 260, stock: 25 },
  { barcode: "10010003", name: "Disposable Vape", price: 400, stock: 15 },
  { barcode: "10010004", name: "Vape Coil", price: 110, stock: 40 },
  { barcode: "10010005", name: "Vape Mod Kit", price: 1800, stock: 5 },
];

function getLocal(key, fallback) {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : fallback;
  } catch {
    return fallback;
  }
}
function setLocal(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

function App() {
  // --- State ---
  const [user, setUser] = useState(() => localStorage.getItem("vapeshop-user") || "");
  const [role, setRole] = useState(() => localStorage.getItem("vapeshop-role") || "admin");
  const [products, setProducts] = useState(() => getLocal("vapeshop-products", DEMO_PRODUCTS));
  const [sales, setSales] = useState(() => getLocal("vapeshop-sales", []));
  const [cart, setCart] = useState([]);
  const [tab, setTab] = useState("pos");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptSale, setReceiptSale] = useState(null);
  const [checkoutSuccess, setCheckoutSuccess] = useState("");
  const [editProductIndex, setEditProductIndex] = useState(null);
  const [prodError, setProdError] = useState("");
  const [prodSuccess, setProdSuccess] = useState("");
  const [posError, setPosError] = useState("");
  const [cartDiscount, setCartDiscount] = useState(0);
  const [cashReceived, setCashReceived] = useState("");
  const [changeDue, setChangeDue] = useState("");

  // --- Refs ---
  const loginUsernameRef = useRef();
  const barcodeRef = useRef();
  const cashInputRef = useRef();

  // --- Effects ---
  useEffect(() => {
    setLocal("vapeshop-products", products);
  }, [products]);
  useEffect(() => {
    setLocal("vapeshop-sales", sales);
  }, [sales]);
  useEffect(() => {
    if (user) localStorage.setItem("vapeshop-user", user);
    if (role) localStorage.setItem("vapeshop-role", role);
  }, [user, role]);
  useEffect(() => {
    // Calculate change due
    let total = getCartTotal();
    let cash = parseFloat(cashReceived) || 0;
    let change = cash - total;
    setChangeDue(cash > 0 ? (change >= 0 ? `Change: ₱${change.toFixed(2)}` : "") : "");
  }, [cart, cartDiscount, cashReceived]);

  // --- Utility ---
  function getCartTotal() {
    let total = cart.reduce((sum, item) => {
      let sub = item.price * item.qty;
      let disc = sub * (item.discount || 0) / 100;
      return sum + (sub - disc);
    }, 0);
    let cartDisc = total * (parseFloat(cartDiscount) || 0) / 100;
    return total - cartDisc;
  }
  function getCartTotalDiscount() {
    let totalDiscount = cart.reduce((sum, item) => {
      let subtotal = item.price * item.qty;
      let itemDisc = subtotal * (item.discount || 0) / 100;
      return sum + itemDisc;
    }, 0);
    return totalDiscount;
  }

  // --- Login ---
  function handleLogin(e) {
    e.preventDefault();
    setLoginLoading(true);
    setTimeout(() => {
      const u = e.target["login-username"].value.trim();
      const p = e.target["login-password"].value;
      const r = e.target["login-role"].value;
      const found = DEMO_USERS.find(
        (user) => user.username === u && user.password === p && user.role === r
      );
      if (found) {
        setUser(u);
        setRole(r);
        setLoginError("");
      } else {
        setLoginError("Invalid username, password, or role.");
      }
      setLoginLoading(false);
    }, 400);
  }
  function handleLogout() {
    setUser("");
    setRole("admin");
    setCart([]);
    setTab("pos");
    localStorage.removeItem("vapeshop-user");
    localStorage.removeItem("vapeshop-role");
    if (loginUsernameRef.current) loginUsernameRef.current.focus();
  }

  // --- Tabs ---
  function handleTab(tabName) {
    setTab(tabName);
    if (tabName === "pos" && barcodeRef.current) barcodeRef.current.focus();
  }

  // --- Products ---
  function handleSaveProduct(e) {
    e.preventDefault();
    let barcode = e.target["p-barcode"].value.trim();
    let name = e.target["p-name"].value.trim();
    let price = parseFloat(e.target["p-price"].value);
    let stock = parseInt(e.target["p-stock"].value, 10);
    setProdError("");
    setProdSuccess("");
    if (!barcode || !name || isNaN(price) || price < 0 || isNaN(stock) || stock < 0) {
      setProdError("Please fill all fields with valid values.");
      return;
    }
    let newProducts = [...products];
    if (editProductIndex !== null) {
      if (newProducts.some((p, i) => p.barcode === barcode && i !== editProductIndex)) {
        setProdError("Barcode already exists.");
        return;
      }
      newProducts[editProductIndex] = { barcode, name, price, stock };
      setProducts(newProducts);
      setProdSuccess("Product updated!");
      handleClearProductForm();
      return;
    }
    if (newProducts.some((p) => p.barcode === barcode)) {
      setProdError("Barcode already exists.");
      return;
    }
    newProducts.push({ barcode, name, price, stock });
    setProducts(newProducts);
    setProdSuccess("Product added!");
    handleClearProductForm();
  }
  function handleEditProduct(idx) {
    setEditProductIndex(idx);
    let p = products[idx];
    setTimeout(() => {
      document.getElementById("p-barcode").value = p.barcode;
      document.getElementById("p-name").value = p.name;
      document.getElementById("p-price").value = p.price;
      document.getElementById("p-stock").value = p.stock;
      document.getElementById("p-edit-index").value = idx;
      document.getElementById("product-save-btn").innerText = "Update Product";
    }, 0);
  }
  function handleDeleteProduct(idx) {
    if (!window.confirm("Delete this product?")) return;
    let newProducts = [...products];
    newProducts.splice(idx, 1);
    setProducts(newProducts);
  }
  function handleClearProductForm() {
    setEditProductIndex(null);
    setTimeout(() => {
      document.getElementById("p-barcode").value = "";
      document.getElementById("p-name").value = "";
      document.getElementById("p-price").value = "";
      document.getElementById("p-stock").value = "";
      document.getElementById("p-edit-index").value = "";
      document.getElementById("prod-error").innerText = "";
      document.getElementById("prod-success").innerText = "";
      document.getElementById("product-save-btn").innerText = "Add Product";
    }, 0);
  }

  // --- POS/Cart ---
  function handleAddProductToCart(e) {
    e.preventDefault();
    let barcode = document.getElementById("barcode").value.trim();
    let qty = parseInt(document.getElementById("cart-qty").value, 10) || 1;
    let discount = parseFloat(document.getElementById("item-discount").value) || 0;
    setPosError("");
    if (!barcode) {
      setPosError("Barcode required.");
      return;
    }
    let prod = products.find((p) => p.barcode === barcode);
    if (!prod) {
      setPosError("Product not found.");
      return;
    }
    if (prod.stock < qty) {
      setPosError("Insufficient stock.");
      return;
    }
    if (qty < 1) {
      setPosError("Quantity must be positive.");
      return;
    }
    if (discount < 0 || discount > 100) {
      setPosError("Discount must be 0-100%");
      return;
    }
    let idx = cart.findIndex((item) => item.barcode === barcode);
    let newCart = [...cart];
    if (idx >= 0) {
      if (prod.stock < newCart[idx].qty + qty) {
        setPosError("Insufficient stock.");
        return;
      }
      newCart[idx].qty += qty;
      newCart[idx].discount = discount;
    } else {
      newCart.push({ barcode, name: prod.name, price: prod.price, qty, discount });
    }
    setCart(newCart);
    document.getElementById("barcode").value = "";
    document.getElementById("cart-qty").value = 1;
    document.getElementById("item-discount").value = 0;
    if (barcodeRef.current) barcodeRef.current.focus();
  }
  function handleUpdateCartQty(idx, val) {
    let qty = parseInt(val, 10) || 1;
    let prod = products.find((p) => p.barcode === cart[idx].barcode);
    if (!prod) return;
    if (qty < 1) qty = 1;
    if (qty > prod.stock) qty = prod.stock;
    let newCart = [...cart];
    newCart[idx].qty = qty;
    setCart(newCart);
  }
  function handleUpdateCartDiscount(idx, val) {
    let disc = parseFloat(val) || 0;
    if (disc < 0) disc = 0;
    if (disc > 100) disc = 100;
    let newCart = [...cart];
    newCart[idx].discount = disc;
    setCart(newCart);
  }
  function handleRemoveCartItem(idx) {
    let newCart = [...cart];
    newCart.splice(idx, 1);
    setCart(newCart);
  }

  // --- Checkout ---
  function handleCheckout() {
    if (cart.length === 0) {
      setCheckoutSuccess("");
      window.alert("Cart is empty!");
      return;
    }
    let saleItems = [];
    let error = "";
    for (const item of cart) {
      let prod = products.find((p) => p.barcode === item.barcode);
      if (!prod || prod.stock < item.qty) {
        error = "Insufficient stock for " + item.name;
        break;
      }
    }
    if (error) {
      window.alert(error);
      return;
    }
    let total = getCartTotal();
    let cash = parseFloat(cashReceived) || 0;
    if (!cashReceived || isNaN(cash) || cash < total) {
      window.alert(`Insufficient cash received. Total: ₱${total.toFixed(2)}`);
      if (cashInputRef.current) cashInputRef.current.focus();
      return;
    }
    let change = cash - total;
    let newProducts = [...products];
    cart.forEach((item) => {
      let prod = newProducts.find((p) => p.barcode === item.barcode);
      if (prod) prod.stock -= item.qty;
      saleItems.push({ ...item });
    });
    setProducts(newProducts);
    let sale = {
      datetime: new Date().toISOString(),
      items: saleItems,
      cartDiscount: cartDiscount,
      total: total,
      cashReceived: cash,
      changeDue: change,
    };
    let newSales = [...sales, sale];
    setSales(newSales);
    setShowReceipt(true);
    setReceiptSale(sale);
    setCart([]);
    setCheckoutSuccess(`Checkout successful! Change: ₱${change.toFixed(2)}`);
    setTimeout(() => setCheckoutSuccess(""), 2000);
  }

  // --- Receipt ---
  function handleCloseReceipt() {
    setShowReceipt(false);
    setReceiptSale(null);
  }
  function handlePrintReceipt() {
    let win = window.open("", "", "width=400,height=600");
    win.document.write(
      `<html><head><title>Receipt</title></head><body style="background:#181926;color:#e2dfec;font-family:Montserrat,Arial,sans-serif;">${document.getElementById("receipt-content").innerHTML}</body></html>`
    );
    win.print();
    win.close();
  }

  // --- Sales ---
  function handleShowReceiptByIndex(idx) {
    setShowReceipt(true);
    setReceiptSale(sales[idx]);
  }
  function handleExportSalesCSV() {
    let rows = [["Date/Time", "Items", "Cart Discount", "Total"]];
    sales.forEach((sale) => {
      let itemsStr = sale.items
        .map(
          (it) => `${it.name} x${it.qty} @₱${it.price} (${it.discount || 0}%)`
        )
        .join("; ");
      rows.push([
        new Date(sale.datetime).toLocaleString(),
        itemsStr,
        sale.cartDiscount || 0,
        sale.total,
      ]);
    });
    let csv = rows.map((r) => r.map((cell) => String(cell).replace(/"/g, '""')).join(",")).join("\n");
    let blob = new Blob([csv], { type: "text/csv" });
    let url = URL.createObjectURL(blob);
    let a = document.createElement("a");
    a.href = url;
    a.download = "sales.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // --- Render ---
  return (
    <div>
      {/* Vape smoke overlay */}
      <div className="smoke">
        <span className="s1"></span>
        <span className="s2"></span>
        <span className="s3"></span>
        <span className="s4"></span>
      </div>
      <div className="logo-container">
        {/* VapeShop SVG Logo */}
        <svg className="vapeshop-logo" viewBox="0 0 64 64" fill="none">
          <ellipse cx="32" cy="32" rx="30" ry="30" fill="url(#vape-circ)" />
          <g>
            <ellipse cx="32" cy="36" rx="14" ry="7" fill="#fff" fillOpacity="0.08" />
            <ellipse cx="32" cy="36" rx="10" ry="4.8" fill="#fff" fillOpacity="0.12" />
            <ellipse cx="32" cy="36" rx="6" ry="2.7" fill="#a388e3" fillOpacity="0.35" />
          </g>
          {/* Vape device */}
          <rect x="25" y="20" width="14" height="22" rx="3.5" fill="#232946" stroke="#a388e3" strokeWidth="2" />
          <rect x="29.5" y="10.5" width="5" height="10" rx="2.5" fill="#a388e3" stroke="#724ec2" strokeWidth="1.5" />
          <ellipse cx="32" cy="10" rx="2.7" ry="1.1" fill="#fff" fillOpacity="0.35" />
          {/* Vapor/smoke */}
          <path d="M32 10 Q31.5 7, 29 8 Q29.5 11, 32 12 Q33 8, 35.5 10 Q34.5 13, 32 13" stroke="#fff" strokeWidth="1.2" fill="none" opacity="0.7" />
          <defs>
            <radialGradient id="vape-circ" cx="0.5" cy="0.4" r="1">
              <stop offset="0%" stopColor="#a388e3" />
              <stop offset="60%" stopColor="#724ec2" />
              <stop offset="100%" stopColor="#1a1b2f" />
            </radialGradient>
          </defs>
        </svg>
        <div className="logo-text">SweetDrops VapeLounge</div>
      </div>
      {/* LOGIN */}
      {!user && (
        <div className="container" id="login-container">
          <form id="login-form" autoComplete="off" onSubmit={handleLogin}>
            <h2>Login</h2>
            <div className="form-group">
              <label htmlFor="login-username">Username</label>
              <input type="text" id="login-username" aria-label="Username" autoComplete="off" autoFocus ref={loginUsernameRef} />
            </div>
            <div className="form-group">
              <label htmlFor="login-password">Password</label>
              <div style={{ position: "relative" }}>
                <input type="password" id="login-password" aria-label="Password" autoComplete="off" />
                {/* Show/hide password button omitted for brevity */}
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="login-role">Role</label>
              <select id="login-role" aria-label="Role" defaultValue={role}>
                <option value="admin">Admin</option>
                <option value="cashier">Cashier</option>
              </select>
            </div>
            <button type="submit" id="login-btn" disabled={loginLoading}>Login</button>
            <span id="login-loading" className={loginLoading ? "" : "hidden"} style={{ marginLeft: 10 }}>Loading...</span>
            <div className="error" id="login-error">{loginError}</div>
          </form>
        </div>
      )}
      {/* MAIN APP */}
      {user && (
        <div className="container" id="main-container">
          <button className="logout" onClick={handleLogout}>Logout</button>
          <h2>Vape Shop</h2>
          <div className="tabs">
            <button className={tab === "pos" ? "active" : ""} onClick={() => handleTab("pos")}>POS</button>
            {role === "admin" && <button className={tab === "products" ? "active" : ""} onClick={() => handleTab("products")}>PRODUCTS</button>}
            {role === "admin" && <button className={tab === "sales" ? "active" : ""} onClick={() => handleTab("sales")}>SALES</button>}
          </div>
          {/* POS TAB */}
          {tab === "pos" && (
            <div id="tab-pos">
              <form id="add-to-cart-form" onSubmit={handleAddProductToCart}>
                <div className="flex-row">
                  <div>
                    <label htmlFor="barcode">Scan/Enter Barcode</label>
                    <input type="text" id="barcode" autoComplete="off" autoFocus ref={barcodeRef} />
                  </div>
                  <div>
                    <label htmlFor="cart-qty">Quantity</label>
                    <input type="number" id="cart-qty" defaultValue={1} min={1} />
                  </div>
                  <div>
                    <label htmlFor="item-discount">Item Discount (%)</label>
                    <input type="number" id="item-discount" defaultValue={0} min={0} max={100} />
                  </div>
                </div>
                <button type="submit" style={{ marginTop: 10 }}>Add to Cart</button>
                <div className="error" id="pos-error">{posError}</div>
              </form>
              <table id="cart-table">
                <thead>
                  <tr>
                    <th>Barcode</th>
                    <th>Name</th>
                    <th>Price</th>
                    <th>Qty</th>
                    <th>Discount %</th>
                    <th>Subtotal</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody id="cart-body">
                  {cart.map((item, i) => {
                    let subtotal = item.price * item.qty;
                    let itemDisc = subtotal * (item.discount || 0) / 100;
                    let afterDisc = subtotal - itemDisc;
                    return (
                      <tr key={item.barcode}>
                        <td>{item.barcode}</td>
                        <td>{item.name}</td>
                        <td>₱{(+item.price).toFixed(2)}</td>
                        <td>
                          <input type="number" value={item.qty} min={1} max={999} style={{ width: 48 }} onChange={e => handleUpdateCartQty(i, e.target.value)} />
                        </td>
                        <td>
                          <input type="number" value={item.discount || 0} min={0} max={100} style={{ width: 48 }} onChange={e => handleUpdateCartDiscount(i, e.target.value)} />
                        </td>
                        <td>₱{afterDisc.toFixed(2)}</td>
                        <td className="actions"><button type="button" onClick={() => handleRemoveCartItem(i)}>Remove</button></td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={4} className="total">Total Discount:</td>
                    <td id="cart-total-discount" className="total">₱{getCartTotalDiscount().toFixed(2)}</td>
                    <td colSpan={2}></td>
                  </tr>
                  <tr>
                    <td colSpan={4} className="total">Total:</td>
                    <td colSpan={3} id="cart-total" className="total">₱{getCartTotal().toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>
              <div className="flex-row" style={{ marginTop: 10 }}>
                <div>
                  <label htmlFor="cart-discount">Cart Discount (%)</label>
                  <input type="number" id="cart-discount" value={cartDiscount} min={0} max={100} style={{ width: 80 }} onChange={e => setCartDiscount(e.target.value)} />
                </div>
                <div></div>
                <div></div>
                <div></div>
              </div>
              {/* Cash Payment Section */}
              <div style={{ marginTop: 14 }}>
                <label htmlFor="cash-received">Cash Received</label>
                <input type="number" id="cash-received" min={0} step={0.01} style={{ width: 120 }} value={cashReceived} onChange={e => setCashReceived(e.target.value)} ref={cashInputRef} />
                <span id="change-due" style={{ marginLeft: 18, fontWeight: "bold", color: changeDue ? "#a388e3" : "#ff8f9c" }}>{changeDue}</span>
              </div>
              <button type="button" onClick={handleCheckout} style={{ marginTop: 14 }}>Checkout</button>
              <div className="success" id="checkout-success">{checkoutSuccess}</div>
            </div>
          )}
          {/* PRODUCTS TAB */}
          {tab === "products" && role === "admin" && (
            <div id="tab-products">
              <h3>Product Management</h3>
              <form id="product-form" onSubmit={handleSaveProduct}>
                <div className="flex-row">
                  <div>
                    <label htmlFor="p-barcode">Barcode</label>
                    <input type="text" id="p-barcode" required />
                  </div>
                  <div>
                    <label htmlFor="p-name">Name</label>
                    <input type="text" id="p-name" required />
                  </div>
                  <div>
                    <label htmlFor="p-price">Price</label>
                    <input type="number" id="p-price" min={0} step={0.01} required />
                  </div>
                  <div>
                    <label htmlFor="p-stock">Stock</label>
                    <input type="number" id="p-stock" min={0} required />
                  </div>
                </div>
                <button type="submit" id="product-save-btn">{editProductIndex !== null ? "Update Product" : "Add Product"}</button>
                <button type="button" onClick={handleClearProductForm}>Clear</button>
                <input type="hidden" id="p-edit-index" />
                <div className="error" id="prod-error">{prodError}</div>
                <div className="success" id="prod-success">{prodSuccess}</div>
              </form>
              <table id="products-table">
                <thead>
                  <tr>
                    <th>Barcode</th>
                    <th>Name</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody id="products-body">
                  {products.map((prod, i) => (
                    <tr key={prod.barcode}>
                      <td>{prod.barcode}</td>
                      <td>{prod.name}</td>
                      <td>₱{(+prod.price).toFixed(2)}</td>
                      <td>{prod.stock}</td>
                      <td>
                        <button className="mini-btn" type="button" onClick={() => handleEditProduct(i)}>Edit</button>
                        <button className="mini-btn" type="button" onClick={() => handleDeleteProduct(i)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {/* SALES TAB */}
          {tab === "sales" && role === "admin" && (
            <div id="tab-sales">
              <h3>Sales History</h3>
              <table id="sales-table">
                <thead>
                  <tr>
                    <th>Date/Time</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Receipt</th>
                  </tr>
                </thead>
                <tbody id="sales-body">
                  {sales.map((sale, i) => {
                    let itemsStr = sale.items.map(it => `${it.name} x${it.qty}`).join("\n");
                    return (
                      <tr key={i}>
                        <td>{new Date(sale.datetime).toLocaleString()}</td>
                        <td>{itemsStr}</td>
                        <td>₱{(+sale.total).toFixed(2)}</td>
                        <td><button type="button" onClick={() => handleShowReceiptByIndex(i)}>View</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <button type="button" onClick={handleExportSalesCSV}>Export CSV</button>
            </div>
          )}
        </div>
      )}
      {/* RECEIPT MODAL */}
      {showReceipt && receiptSale && (
        <div id="receipt-modal" style={{ position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", background: "rgba(0,0,0,0.3)", zIndex: 1000, backdropFilter: "blur(2px)" }}>
          <div className="receipt" id="receipt-content">
            <h3>VapeShop POS Receipt</h3>
            <div>Date/Time: {new Date(receiptSale.datetime).toLocaleString()}</div>
            <hr />
            <table style={{ width: "100%", fontSize: 14 }}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Disc%</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {receiptSale.items.map((item, i) => {
                  let sub = item.price * item.qty;
                  let disc = sub * (item.discount || 0) / 100;
                  let afterDisc = sub - disc;
                  return (
                    <tr key={i}>
                      <td>{item.name}</td>
                      <td>{item.qty}</td>
                      <td>₱{item.price.toFixed(2)}</td>
                      <td>{item.discount || 0}</td>
                      <td>₱{afterDisc.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <hr />
            <div className="total">Cart Discount: {receiptSale.cartDiscount || 0}%</div>
            <div className="total">Total: <b>₱{(+receiptSale.total).toFixed(2)}</b></div>
            <div className="total">Cash Received: <b>₱{receiptSale.cashReceived ? receiptSale.cashReceived.toFixed(2) : "0.00"}</b></div>
            <div className="total">Change: <b>₱{receiptSale.changeDue ? receiptSale.changeDue.toFixed(2) : "0.00"}</b></div>
            <hr />
            <div className="center">Thank you!</div>
          </div>
          <div className="center" style={{ marginTop: 8 }}>
            <button type="button" onClick={handlePrintReceipt}>Print</button>
            <button type="button" onClick={handleCloseReceipt}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
