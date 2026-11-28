
import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import {
  ShoppingBag, Search, Heart, Plus, Minus, Trash2,
  ArrowRight, Package, LogIn, LogOut, LayoutDashboard,
  Store, ClipboardList
} from 'lucide-react';
import './style.css';

const envUrl = import.meta.env.VITE_SUPABASE_URL;
const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const sb = envUrl && envKey ? createClient(envUrl, envKey) : null;

const key = 'yakoot_mvp_products';
const ordersKey = 'yakoot_mvp_orders';

const seed = [
  {
    id: 'p1',
    name: 'ترينج ياقوت كلاسيك',
    category: 'ترينجات',
    price: 850,
    oldPrice: 1000,
    stock: 8,
    sizes: 'M,L,XL,XXL',
    colors: 'أسود,رمادي',
    image: '',
    description: 'خامة مريحة وتصميم عملي للاستخدام اليومي.'
  },
  {
    id: 'p2',
    name: 'تيشيرت أساسي',
    category: 'تيشيرتات',
    price: 320,
    oldPrice: 0,
    stock: 12,
    sizes: 'M,L,XL',
    colors: 'أبيض,أسود',
    image: '',
    description: 'قطعة أساسية بتصميم بسيط.'
  }
];

const read = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};

const money = n => `${Number(n || 0).toLocaleString('ar-EG')} ج.م`;

function App() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('الكل');
  const [page, setPage] = useState('store');
  const [adminTab, setAdminTab] = useState('products');
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [checkout, setCheckout] = useState(false);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    phone2: '',
    governorate: '',
    area: '',
    address: '',
    notes: ''
  });

  const [editing, setEditing] = useState(null);

  const emptyDraft = {
    name: '',
    category: 'ترينجات',
    price: '',
    oldPrice: '',
    stock: '',
    sizes: '',
    colors: '',
    image: '',
    description: ''
  };

  const [draft, setDraft] = useState(emptyDraft);

  const load = async () => {
    if (sb) {
      const [p, o] = await Promise.all([
        sb.from('yakoot_products').select('*').order('created_at', { ascending: false }),
        sb.from('yakoot_orders').select('*').order('created_at', { ascending: false })
      ]);

      if (!p.error) setProducts(p.data || []);
      if (!o.error) setOrders(o.data || []);
      else setOrders(read(ordersKey, []));
    } else {
      setProducts(read(key, seed));
      setOrders(read(ordersKey, []));
    }
  };

  useEffect(() => {
    load();

    if (sb) {
      sb.auth.getSession().then(({ data }) => setSession(data.session));
    }
  }, []);

  useEffect(() => {
    if (!sb) {
      localStorage.setItem(key, JSON.stringify(products));
    }
  }, [products]);

  useEffect(() => {
    if (!sb) {
      localStorage.setItem(ordersKey, JSON.stringify(orders));
    }
  }, [orders]);

  useEffect(() => {
    if (sb) {
      const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
      return () => data.subscription.unsubscribe();
    }
  }, []);

  const categories = [
    'الكل',
    ...new Set(products.map(p => p.category).filter(Boolean))
  ];

  const filtered = products.filter(p =>
    (category === 'الكل' || p.category === category) &&
    (`${p.name} ${p.category}`.toLowerCase().includes(search.toLowerCase()))
  );

  const total = cart.reduce(
    (s, i) => s + Number(i.price) * i.qty,
    0
  );

  const add = p => {
    setCart(c => {
      const found = c.find(x => x.id === p.id);

      return found
        ? c.map(x =>
            x.id === p.id ? { ...x, qty: x.qty + 1 } : x
          )
        : [...c, { ...p, qty: 1 }];
    });
  };

  const remove = id => {
    setCart(c => c.filter(x => x.id !== id));
  };

  const qty = (id, n) => {
    setCart(c =>
      c.map(x =>
        x.id === id
          ? { ...x, qty: Math.max(1, x.qty + n) }
          : x
      )
    );
  };

  const saveProduct = async () => {
    const obj = {
      ...draft,
      price: Number(draft.price || 0),
      oldPrice: Number(draft.oldPrice || 0),
      stock: Number(draft.stock || 0),
      sizes: draft.sizes,
      colors: draft.colors
    };

    if (!obj.name.trim()) {
      setNotice('اكتب اسم المنتج');
      return;
    }

    if (sb) {
      const dbObj = {
        name: obj.name,
        category: obj.category,
        price: obj.price,
        old_price: obj.oldPrice,
        stock: obj.stock,
        sizes: obj.sizes,
        colors: obj.colors,
        image_url: obj.image,
        description: obj.description
      };

      const result = editing
        ? await sb.from('yakoot_products').update(dbObj).eq('id', editing)
        : await sb.from('yakoot_products').insert(dbObj);

      if (result.error) {
        setNotice(result.error.message);
        return;
      }

      await load();
    } else {
      setProducts(ps =>
        editing
          ? ps.map(p => p.id === editing ? { ...obj, id: editing } : p)
          : [{ ...obj, id: crypto.randomUUID() }, ...ps]
      );
    }

    setDraft(emptyDraft);
    setEditing(null);
    setNotice('تم حفظ المنتج');
  };

  const editProduct = p => {
    setEditing(p.id);

    setDraft({
      name: p.name || '',
      category: p.category || 'ترينجات',
      price: p.price || '',
      oldPrice: p.oldPrice ?? p.old_price ?? '',
      stock: p.stock || 0,
      sizes: p.sizes || '',
      colors: p.colors || '',
      image: p.image || p.image_url || '',
      description: p.description || ''
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deleteProduct = async id => {
    if (!confirm('حذف المنتج؟')) return;

    if (sb) {
      const r = await sb.from('yakoot_products').delete().eq('id', id);

      if (r.error) {
        setNotice(r.error.message);
        return;
      }

      await load();
    } else {
      setProducts(ps => ps.filter(p => p.id !== id));
    }
  };

  const submitOrder = async e => {
    e.preventDefault();

    if (!cart.length) return;

    const row = {
      customer_name: form.name,
      phone: form.phone,
      phone2: form.phone2 || null,
      governorate: form.governorate,
      area: form.area,
      address: form.address,
      notes: form.notes || null,
      total,
      items: cart.map(i => ({
        product_id: i.id,
        name: i.name,
        price: i.price,
        qty: i.qty
      }))
    };

    if (sb) {
      const { data, error } = await sb
        .from('yakoot_orders')
        .insert({
          customer_name: row.customer_name,
          phone: row.phone,
          phone2: row.phone2,
          governorate: row.governorate,
          area: row.area,
          address: row.address,
          notes: row.notes,
          total: row.total,
          items: row.items,
          status: 'new'
        })
        .select()
        .single();

      if (error) {
        setNotice('تعذر تسجيل الطلب: ' + error.message);
        return;
      }

      setOrders(o => [data, ...o]);
    } else {
      setOrders(o => [
        {
          ...row,
          id: crypto.randomUUID(),
          status: 'new',
          created_at: new Date().toISOString()
        },
        ...o
      ]);
    }

    setCart([]);
    setCheckout(false);
    setNotice('تم استلام طلبك بنجاح!');
  };

  const login = async e => {
    e.preventDefault();

    if (!sb) {
      setNotice('لازم تضيف إعدادات Supabase لتفعيل تسجيل الدخول الحقيقي.');
      return;
    }

    const { data, error } = await sb.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      setNotice(error.message);
    } else {
      setSession(data.session);
      setPage('admin');
      setNotice('تم تسجيل الدخول');
    }
  };

  const logout = async () => {
    if (sb) await sb.auth.signOut();

    setSession(null);
    setPage('store');
  };

  const updateOrder = async (id, status) => {
    if (sb) {
      const r = await sb
        .from('yakoot_orders')
        .update({ status })
        .eq('id', id);

      if (r.error) {
        setNotice(r.error.message);
        return;
      }

      await load();
    } else {
      setOrders(os =>
        os.map(o => o.id === id ? { ...o, status } : o)
      );
    }
  };

  const adminOpen = () => {
    setPage('admin');
    setAdminTab('products');
  };

  return (
    <div className="app">
      <header>
        <div className="brand">
          <span className="brandmark">Y</span>
          <div>
            <b>YAKOOT</b>
            <small>STORE</small>
          </div>
        </div>

        <nav>
          <button
            onClick={() => setPage('store')}
            className={page === 'store' ? 'active' : ''}
          >
            <Store size={16} /> المتجر
          </button>

          <button
            onClick={() => setPage('cart')}
            className={page === 'cart' ? 'active' : ''}
          >
            <ShoppingBag size={16} /> السلة
            <em>{cart.reduce((s, x) => s + x.qty, 0)}</em>
          </button>

          <button
            onClick={adminOpen}
            className={page === 'admin' ? 'active' : ''}
          >
            <LayoutDashboard size={16} /> الإدارة
          </button>
        </nav>
      </header>

      {page === 'store' && (
        <>
          <section className="hero">
            <div className="hero-copy">
              <span className="eyebrow">YAKOOT COLLECTION</span>
              <h1>
                اختيارك.<br />
                <span>ستايلك.</span>
              </h1>
              <p>اكتشف قطع مختارة بتصميم مميز وراحة تناسب يومك.</p>
              <button
                className="gold"
                onClick={() =>
                  document.getElementById('catalog').scrollIntoView({
                    behavior: 'smooth'
                  })
                }
              >
                تسوق المجموعة <ArrowRight size={17} />
              </button>
            </div>

            <div className="hero-symbol">
              Y<span>✦</span>
            </div>
          </section>

          <section id="catalog" className="catalog">
            <div className="section-head">
              <div>
                <small>OUR PRODUCTS</small>
                <h2>تسوق المنتجات</h2>
              </div>

              <div className="search">
                <Search size={17} />
                <input
                  placeholder="ابحث عن منتج..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="chips">
              {categories.map(c => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={category === c ? 'selected' : ''}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="products">
              {filtered.map(p => (
                <article className="product" key={p.id}>
                  <div
                    className="product-img"
                    onClick={() => setNotice(p.description || p.name)}
                  >
                    {(p.image || p.image_url) ? (
                      <img
                        src={p.image || p.image_url}
                        alt={p.name}
                      />
                    ) : (
                      <div className="image-placeholder">
                        <span>YAKOOT</span>
                        <Package size={40} />
                      </div>
                    )}

                    <button
                      className="heart"
                      onClick={e => {
                        e.stopPropagation();
                        setFavorites(f =>
                          f.includes(p.id)
                            ? f.filter(x => x !== p.id)
                            : [...f, p.id]
                        );
                      }}
                    >
                      <Heart
                        size={17}
                        fill={favorites.includes(p.id) ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>

                  <div className="product-info">
                    <small>{p.category}</small>
                    <h3>{p.name}</h3>

                    <div className="price">
                      {money(p.price)}
                      {(p.oldPrice || p.old_price) > p.price && (
                        <del>{money(p.oldPrice || p.old_price)}</del>
                      )}
                    </div>

                    <div className="meta">
                      {p.sizes && <span>المقاسات: {p.sizes}</span>}
                      <span>متاح: {p.stock ?? '—'}</span>
                    </div>

                    <button
                      className="add"
                      disabled={!Number(p.stock)}
                      onClick={() => add(p)}
                    >
                      {Number(p.stock) ? 'أضف للسلة' : 'نفد المخزون'}
                      <Plus size={16} />
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {filtered.length === 0 && (
              <p className="empty">لا توجد منتجات مطابقة</p>
            )}
          </section>
        </>
      )}

      {page === 'cart' && (
        <main className="panel">
          <h2>سلة التسوق</h2>

          {!cart.length ? (
            <p className="empty">السلة فارغة حاليًا.</p>
          ) : (
            <>
              <div className="cart-list">
                {cart.map(i => (
                  <div className="cart-row" key={i.id}>
                    <div className="mini-img">
                      {(i.image || i.image_url)
                        ? <img src={i.image || i.image_url} alt={i.name} />
                        : <span>Y</span>}
                    </div>

                    <div className="grow">
                      <b>{i.name}</b>
                      <small>{money(i.price)}</small>

                      <div className="stepper">
                        <button onClick={() => qty(i.id, -1)}>
                          <Minus size={14} />
                        </button>
                        {i.qty}
                        <button onClick={() => qty(i.id, 1)}>
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>

                    <button
                      className="icon-btn"
                      onClick={() => remove(i.id)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="total">
                <span>الإجمالي</span>
                <strong>{money(total)}</strong>
              </div>

              <button
                className="gold wide"
                onClick={() => setCheckout(true)}
              >
                إتمام الطلب
              </button>
            </>
          )}
        </main>
      )}

      {page === 'admin' && (
        <main className="admin">
          <div className="admin-head">
            <div>
              <small>CONTROL CENTER</small>
              <h2>لوحة الإدارة</h2>
            </div>

            {session && (
              <button className="outline" onClick={logout}>
                <LogOut size={16} /> خروج
              </button>
            )}
          </div>

          {!session ? (
            <form className="login" onSubmit={login}>
              <LogIn size={28} />
              <h3>تسجيل دخول الإدارة</h3>
              <p>
                {sb
                  ? 'استخدم حساب Supabase Admin.'
                  : 'تفعيل تسجيل الدخول يحتاج إعداد Supabase أولاً.'}
              </p>

              <input
                type="email"
                placeholder="البريد الإلكتروني"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />

              <input
                type="password"
                placeholder="كلمة المرور"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />

              <button className="gold wide">دخول</button>
            </form>
          ) : (
            <>
              <div className="admin-tabs">
                <button
                  className={adminTab === 'products' ? 'sel' : ''}
                  onClick={() => setAdminTab('products')}
                >
                  <Package size={16} /> المنتجات
                </button>

                <button
                  className={adminTab === 'orders' ? 'sel' : ''}
                  onClick={() => setAdminTab('orders')}
                >
                  <ClipboardList size={16} /> الطلبات ({orders.length})
                </button>
              </div>

              {adminTab === 'products' ? (
                <>
                  <form
                    className="product-form"
                    onSubmit={e => {
                      e.preventDefault();
                      saveProduct();
                    }}
                  >
                    <h3>{editing ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h3>

                    <div className="fields">
                      <input
                        placeholder="اسم المنتج"
                        value={draft.name}
                        onChange={e => setDraft({ ...draft, name: e.target.value })}
                        required
                      />

                      <input
                        placeholder="القسم"
                        value={draft.category}
                        onChange={e => setDraft({ ...draft, category: e.target.value })}
                      />

                      <input
                        type="number"
                        placeholder="السعر"
                        value={draft.price}
                        onChange={e => setDraft({ ...draft, price: e.target.value })}
                        required
                      />

                      <input
                        type="number"
                        placeholder="السعر قبل الخصم"
                        value={draft.oldPrice}
                        onChange={e => setDraft({ ...draft, oldPrice: e.target.value })}
                      />

                      <input
                        type="number"
                        placeholder="المخزون"
                        value={draft.stock}
                        onChange={e => setDraft({ ...draft, stock: e.target.value })}
                      />

                      <input
                        placeholder="المقاسات (افصل بفاصلة)"
                        value={draft.sizes}
                        onChange={e => setDraft({ ...draft, sizes: e.target.value })}
                      />

                      <input
                        placeholder="الألوان"
                        value={draft.colors}
                        onChange={e => setDraft({ ...draft, colors: e.target.value })}
                      />

                      <input
                        className="full"
                        placeholder="رابط صورة المنتج"
                        value={draft.image}
                        onChange={e => setDraft({ ...draft, image: e.target.value })}
                      />

                      <textarea
                        className="full"
                        placeholder="وصف المنتج"
                        value={draft.description}
                        onChange={e => setDraft({ ...draft, description: e.target.value })}
                      />
                    </div>

                    <div className="form-actions">
                      <button className="gold" type="submit">
                        <Plus size={16} />
                        {editing ? 'حفظ التعديل' : 'حفظ المنتج'}
                      </button>

                      {editing && (
                        <button
                          type="button"
                          className="outline"
                          onClick={() => {
                            setEditing(null);
                            setDraft(emptyDraft);
                          }}
                        >
                          إلغاء
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="admin-products">
                    <h3>المنتجات ({products.length})</h3>

                    {products.map(p => (
                      <div className="admin-product" key={p.id}>
                        <div className="mini-img">
                          {(p.image || p.image_url)
                            ? <img src={p.image || p.image_url} alt={p.name} />
                            : <span>Y</span>}
                        </div>

                        <div className="grow">
                          <b>{p.name}</b>
                          <small>
                            {money(p.price)} · مخزون {p.stock || 0}
                          </small>
                        </div>

                        <button
                          className="outline"
                          onClick={() => editProduct(p)}
                        >
                          تعديل
                        </button>

                        <button
                          className="icon-btn"
                          onClick={() => deleteProduct(p.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="orders">
                  <h3>الطلبات ({orders.length})</h3>

                  {orders.length === 0 ? (
                    <p className="empty">لا توجد طلبات بعد</p>
                  ) : (
                    orders.map(o => (
                      <div className="order" key={o.id}>
                        <div>
                          <b>{o.customer_name}</b>
                          <small>{o.phone} · {o.governorate} / {o.area}</small>
                          <small>{o.address}</small>
                          <strong>{money(o.total)}</strong>
                        </div>

                        <select
                          value={o.status || 'new'}
                          onChange={e => updateOrder(o.id, e.target.value)}
                        >
                          <option value="new">جديد</option>
                          <option value="processing">قيد التجهيز</option>
                          <option value="shipped">تم الشحن</option>
                          <option value="delivered">تم التسليم</option>
                          <option value="cancelled">ملغي</option>
                        </select>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </main>
      )}

      <footer>
        <b>YAKOOT STORE</b>
        <span>© 2026 · اختيارات تليق بك</span>
      </footer>

      {notice && (
        <div className="toast" onClick={() => setNotice('')}>
          {notice}
          <button>×</button>
        </div>
      )}

      {checkout && (
        <div className="modal-back">
          <form className="checkout" onSubmit={submitOrder}>
            <button
              type="button"
              className="close"
              onClick={() => setCheckout(false)}
            >
              ×
            </button>

            <h2>بيانات الطلب</h2>
            <p>الإجمالي: <b>{money(total)}</b></p>

            <div className="fields">
              <input
                placeholder="الاسم بالكامل"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                required
              />

              <input
                placeholder="رقم الهاتف"
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                required
              />

              <input
                placeholder="رقم إضافي (اختياري)"
                value={form.phone2}
                onChange={e => setForm({ ...form, phone2: e.target.value })}
              />

              <input
                placeholder="المحافظة"
                value={form.governorate}
                onChange={e => setForm({ ...form, governorate: e.target.value })}
                required
              />

              <input
                placeholder="المنطقة / المدينة"
                value={form.area}
                onChange={e => setForm({ ...form, area: e.target.value })}
                required
              />

              <textarea
                className="full"
                placeholder="العنوان بالتفصيل"
                value={form.address}
                onChange={e => setForm({ ...form, address: e.target.value })}
                required
              />

              <textarea
                className="full"
                placeholder="ملاحظات (اختياري)"
                value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
              />
            </div>

            <button className="gold wide">
              تأكيد الطلب · دفع عند الاستلام
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
