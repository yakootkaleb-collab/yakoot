import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { ShoppingBag, Search, Heart, Plus, Minus, Trash2, ArrowRight, Package, LogIn, LogOut, LayoutDashboard, Store, ClipboardList, Video, X, Upload, LockKeyhole } from 'lucide-react';
import './style.css';


const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const sb = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
const mediaBucket = 'yakoot-media';
const localProductsKey = 'yakoot_products_local_v2';
const localOrdersKey = 'yakoot_orders_local_v2';
const money = (v) => `${Number(v || 0).toLocaleString('ar-EG')} ج.م`;
const slugify = (value) => String(value || '').trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || `product-${Date.now()}`;
const localRead = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const fileSafeName = (name) => String(name || 'file').replace(/[^\p{L}\p{N}._-]+/gu, '-');


function App() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cart, setCart] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('الكل');
  const [page, setPage] = useState('store');
  const [adminTab, setAdminTab] = useState('products');
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [mediaFiles, setMediaFiles] = useState([]);
  const [form, setForm] = useState({ name: '', phone: '', phone2: '', governorate: '', city: '', address: '', notes: '' });
  const [editing, setEditing] = useState(null);
  const emptyDraft = { name: '', category: 'ترينجات', price: '', oldPrice: '', stock: '', sizes: '', colors: '', description: '', isFeatured: false };
  const [draft, setDraft] = useState(emptyDraft);

  const notify = (msg) => setNotice(msg);

  const normalizeProduct = (p) => {
    const variants = p.product_variants || [];
    const media = (p.product_media || []).slice().sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    const sizeChart = p.size_chart || {};
    return {
      ...p,
      category: p.categories?.name || p.category || 'منتجات',
      stock: variants.reduce((sum, v) => sum + Number(v.stock || 0), 0),
      sizes: sizeChart.sizes || p.sizes || '',
      colors: sizeChart.colors || p.colors || '',
      image: media[0]?.media_url || p.media_urls?.[0] || p.image || '',
      media,
      oldPrice: p.old_price || p.oldPrice || 0
    };
  };


  const loadData = async () => {
    if (!sb) {
      setProducts(localRead(localProductsKey, []));
      setOrders(localRead(localOrdersKey, []));
      setCategories([]);
      return;
    }
    const requests = [
      sb.from('products').select('*, categories(name), product_media(*), product_variants(*)').order('created_at', { ascending: false }),
      sb.from('categories').select('id,name').eq('is_active', true).order('name')
    ];
    if (isAdmin) requests.push(sb.from('orders').select('*').order('created_at', { ascending: false }));
    const results = await Promise.all(requests);
    const pr = results[0], cr = results[1], ord = results[2];
    if (pr.error) notify(`تعذر تحميل المنتجات: ${pr.error.message}`);
    if (cr.error) notify(`تعذر تحميل الأقسام: ${cr.error.message}`);
    if (ord?.error) notify(`تعذر تحميل الطلبات: ${ord.error.message}`);
    if (!pr.error) setProducts((pr.data || []).map(normalizeProduct));
    if (!cr.error) setCategories(cr.data || []);
    if (ord && !ord.error) setOrders(ord.data || []);
    return !pr.error && !cr.error && (!ord || !ord.error);
  };

  useEffect(() => {
    loadData();
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') { setRecoveryMode(true); setPage('admin'); }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => { if (isAdmin) loadData(); }, [isAdmin]);
  useEffect(() => { if (!sb) localStorage.setItem(localProductsKey, JSON.stringify(products)); }, [products]);
  useEffect(() => { if (!sb) localStorage.setItem(localOrdersKey, JSON.stringify(orders)); }, [orders]);

  useEffect(() => {
    let cancelled = false;
    const checkAdmin = async () => {
      if (!sb || !session?.user?.id) {
        if (!cancelled) setIsAdmin(false);
        return;
      }
      const { data, error } = await sb.from('yakoot_admins').select('user_id').eq('user_id', session.user.id).limit(1);
      if (cancelled) return;
      if (error) {
        setIsAdmin(false);
        notify(`خطأ التحقق من الإدارة: ${error.message}`);
        return;
      }
      setIsAdmin(Array.isArray(data) && data.length > 0);
    };
    checkAdmin();
    return () => { cancelled = true; };
  }, [session]);


  const categoriesForView = useMemo(() => ['الكل', ...new Set([...categories.map(c => c.name), ...products.map(p => p.category)].filter(Boolean))], [categories, products]);
  const filtered = products.filter(p => p.is_active !== false && (category === 'الكل' || p.category === category) && `${p.name} ${p.category} ${p.description || ''}`.toLowerCase().includes(search.toLowerCase()));
  const total = cart.reduce((sum, i) => sum + Number(i.price || 0) * i.qty, 0);
  const addToCart = (p) => setCart(c => { const found = c.find(i => i.id === p.id); return found ? c.map(i => i.id === p.id ? { ...i, qty: Math.min(i.qty + 1, Math.max(Number(p.stock || 0), 1)) } : i) : [...c, { ...p, qty: 1 }]; });
  const removeFromCart = id => setCart(c => c.filter(i => i.id !== id));
  const changeQty = (id, amount) => setCart(c => c.map(i => i.id === id ? { ...i, qty: Math.max(1, Math.min(i.qty + amount, Number(i.stock || i.qty + amount))) } : i));

  const getCategoryId = async (name) => {
    const existing = categories.find(c => c.name === name);
    if (existing) return existing.id;
    if (!sb) return null;
    const { data, error } = await sb.from('categories').insert({ name, slug: slugify(name), is_active: true }).select('id').single();
    if (error) throw error;
    return data.id;
  };

  const uploadMedia = async (productId, files) => {
    if (!sb || !files?.length) return [];
    const inserted = [];
    for (const file of files) {
      if (!file || !file.type || (!file.type.startsWith('image/') && !file.type.startsWith('video/'))) {
        throw new Error(`نوع الملف غير مدعوم: ${file?.name || 'ملف غير معروف'}`);
      }
      const type = file.type.startsWith('video/') ? 'video' : 'image';
      const path = `${productId}/${Date.now()}-${crypto.randomUUID()}-${fileSafeName(file.name)}`;
      const { error: uploadError } = await sb.storage.from(mediaBucket).upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type });
      if (uploadError) throw new Error(`فشل رفع ${file.name}: ${uploadError.message}`);
      const { data: publicData } = sb.storage.from(mediaBucket).getPublicUrl(path);
      const mediaRow = { product_id: productId, media_url: publicData.publicUrl, media_type: type, sort_order: inserted.length };
      const { data, error } = await sb.from('product_media').insert(mediaRow).select().single();
      if (error) throw new Error(`تم رفع ${file.name} لكن فشل تسجيله بالمنتج: ${error.message}`);
      inserted.push(data);
    }
    return inserted;
  };


  const saveProduct = async (e) => {
    e?.preventDefault();
    if (!draft.name.trim()) return notify('اكتب اسم المنتج أولًا.');
    if (sb && !isAdmin) return notify('حسابك غير مسموح له بإدارة المنتجات.');
    if (sb && mediaFiles.length && !isAdmin) return notify('لا توجد صلاحية لرفع الملفات.');
    setBusy(true);
    try {
      const categoryId = await getCategoryId(draft.category.trim() || 'منتجات');
      const dbProduct = {
        name: draft.name.trim(), slug: slugify(draft.name), description: draft.description || '', category_id: categoryId,
        price: Number(draft.price || 0), old_price: Number(draft.oldPrice || 0),
        discount_percent: draft.oldPrice && Number(draft.oldPrice) > Number(draft.price) ? Math.round((Number(draft.oldPrice) - Number(draft.price)) / Number(draft.oldPrice) * 100) : 0,
        is_featured: !!draft.isFeatured, is_active: true,
        size_chart: { sizes: draft.sizes, colors: draft.colors }
      };
      let productId;
      if (sb) {
        let result;
        if (editing) result = await sb.from('products').update(dbProduct).eq('id', editing).select('id').single();
        else result = await sb.from('products').insert(dbProduct).select('id').single();
        if (result.error) throw result.error;
        productId = result.data.id;
        if (editing) {
          const { error: vdel } = await sb.from('product_variants').delete().eq('product_id', productId);
          if (vdel) throw vdel;
        }
        const { error: vError } = await sb.from('product_variants').insert({ product_id: productId, color: draft.colors || 'متعدد', size: draft.sizes || 'متعدد', stock: Number(draft.stock || 0), sku: null });
        if (vError) throw vError;
        if (mediaFiles.length) {
          try {
            await uploadMedia(productId, mediaFiles);
          } catch (mediaError) {
            await loadData();
            setDraft(emptyDraft); setEditing(null); setMediaFiles([]);
            notify(`تم حفظ المنتج، لكن رفع الملفات لم يكتمل: ${mediaError.message || mediaError}`);
            return;
          }
        }
      } else {
        const product = { ...dbProduct, id: editing || crypto.randomUUID(), category: draft.category, stock: Number(draft.stock || 0), sizes: draft.sizes, colors: draft.colors, image: '', media: [] };
        productId = product.id;
        setProducts(prev => editing ? prev.map(p => p.id === editing ? product : p) : [product, ...prev]);
      }
      await loadData();
      setDraft(emptyDraft); setEditing(null); setMediaFiles([]); notify('تم حفظ المنتج بنجاح.');
    } catch (err) { notify(`تعذر حفظ المنتج: ${err.message || err}`); }
    finally { setBusy(false); }
  };

  const editProduct = p => {
    setEditing(p.id);
    setDraft({ name: p.name || '', category: p.category || 'ترينجات', price: p.price || '', oldPrice: p.oldPrice || p.old_price || '', stock: p.stock || 0, sizes: p.sizes || '', colors: p.colors || '', description: p.description || '', isFeatured: !!p.is_featured });
    setMediaFiles([]); window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const deleteProduct = async id => {
    if (!confirm('حذف المنتج نهائيًا؟')) return;
    if (sb && !isAdmin) return notify('حسابك غير مسموح له بإدارة المنتجات.');
    if (sb) {
      const { error } = await sb.from('products').delete().eq('id', id);
      if (error) return notify(`تعذر حذف المنتج: ${error.message}`);
      await loadData();
    } else setProducts(p => p.filter(x => x.id !== id));
  };
  const deleteMedia = async (mediaItem) => {
    if (!sb || !isAdmin) return notify('لازم تكون مسجل كمدير لحذف الصور.');
    if (!confirm('حذف الملف من المنتج؟')) return;
    const bucketPrefix = `/storage/v1/object/public/${mediaBucket}/`;
    const path = mediaItem.media_url.split(bucketPrefix)[1];
    if (path) { const { error: storageError } = await sb.storage.from(mediaBucket).remove([decodeURIComponent(path)]); if (storageError) return notify(storageError.message); }
    const { error } = await sb.from('product_media').delete().eq('id', mediaItem.id);
    if (error) notify(error.message); else { await loadData(); notify('تم حذف الملف.'); }
  };


  const submitOrder = async (e) => {
    e.preventDefault(); if (!cart.length) return;
    if (!form.name.trim() || !form.phone.trim() || !form.governorate.trim() || !form.city.trim() || !form.address.trim()) return notify('من فضلك أكمل بيانات الطلب.');
    setBusy(true);
    try {
      if (sb) {
        const { data: customer, error: custError } = await sb.from('customers').insert({ full_name: form.name, phone: form.phone, second_phone: form.phone2 || null, governorate: form.governorate, city: form.city, address: form.address }).select('id').single();
        if (custError) throw custError;
        const orderInsert = { customer_id: customer.id, customer_name: form.name, phone: form.phone, second_phone: form.phone2 || null, governorate: form.governorate, city: form.city, address: form.address, payment_method: 'cash_on_delivery', payment_status: 'pending', order_status: 'new', subtotal: total, shipping_fee: 0, total, customer_notes: form.notes || null };
        const { data: order, error: orderError } = await sb.from('orders').insert(orderInsert).select().single();
        if (orderError) throw orderError;
        const items = cart.map(i => ({ order_id: order.id, product_id: i.id, product_name: i.name, color: '', size: '', quantity: i.qty, unit_price: Number(i.price), line_total: Number(i.price) * i.qty }));
        const { error: itemsError } = await sb.from('order_items').insert(items);
        if (itemsError) { await sb.from('orders').delete().eq('id', order.id); throw itemsError; }
      } else {
        setOrders(prev => [{ id: crypto.randomUUID(), customer_name: form.name, phone: form.phone, governorate: form.governorate, city: form.city, address: form.address, total, order_status: 'new', created_at: new Date().toISOString() }, ...prev]);
      }
      setCart([]); setCheckout(false); setForm({ name: '', phone: '', phone2: '', governorate: '', city: '', address: '', notes: '' }); await loadData(); notify('تم تسجيل الطلب بنجاح.');
    } catch (err) { notify(`تعذر تسجيل الطلب: ${err.message || err}`); }
    finally { setBusy(false); }
  };

  const login = async (e) => { e.preventDefault(); if (!sb) return notify('إعدادات Supabase غير موجودة.'); setBusy(true); const { data, error } = await sb.auth.signInWithPassword({ email, password }); setBusy(false); if (error) notify(error.message); else { setSession(data.session); setPage('admin'); notify('تم تسجيل الدخول.'); } };
  const sendRecovery = async () => { if (!sb || !email.trim()) return notify('اكتب البريد الإلكتروني أولًا.'); setBusy(true); const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/` }); setBusy(false); notify(error ? error.message : 'تم إرسال رابط استعادة كلمة المرور إلى بريدك.'); };
  const updatePassword = async (e) => { e.preventDefault(); if (newPassword.length < 8) return notify('كلمة المرور الجديدة لازم تكون 8 أحرف على الأقل.'); setBusy(true); const { error } = await sb.auth.updateUser({ password: newPassword }); setBusy(false); if (error) notify(error.message); else { setRecoveryMode(false); setNewPassword(''); notify('تم تحديث كلمة المرور.'); } };
  const logout = async () => { if (sb) await sb.auth.signOut(); setSession(null); setIsAdmin(false); setPage('store'); };
  const updateOrder = async (id, status) => { if (sb) { if (!isAdmin) return notify('غير مسموح.'); const { error } = await sb.from('orders').update({ order_status: status }).eq('id', id); if (error) return notify(error.message); await loadData(); } else setOrders(o => o.map(x => x.id === id ? { ...x, order_status: status } : x)); };
  const adminOpen = () => { setPage('admin'); setAdminTab('products'); };
  const mainMedia = (p) => p.media?.[0]?.media_url || p.image || '';

  return <div className="app">
    <header className="site-header"><div className="brand"><span className="brandmark">Y</span><div><b>YAKOOT</b><small>STORE</small></div></div>
      <nav><button className={page === 'store' ? 'active' : ''} onClick={() => setPage('store')}><Store size={16}/> المتجر</button><button className={page === 'cart' ? 'active' : ''} onClick={() => setPage('cart')}><ShoppingBag size={16}/> السلة <em>{cart.reduce((s, x) => s + x.qty, 0)}</em></button><button className={page === 'admin' ? 'active' : ''} onClick={adminOpen}><LayoutDashboard size={16}/> الإدارة</button></nav>
    </header>
    {page === 'store' && <><section className="hero"><div className="hero-copy"><span className="eyebrow">YAKOOT COLLECTION</span><h1>اختيارك.<br/><span>ستايلك.</span></h1><p>اكتشف قطع مختارة بتصميم مميز وراحة تناسب يومك.</p><button className="gold" onClick={() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })}>تسوق المجموعة <ArrowRight size={17}/></button></div><div className="hero-symbol">Y<span>✦</span></div></section>
      <section id="catalog" className="catalog"><div className="section-head"><div><small>OUR PRODUCTS</small><h2>تسوق المنتجات</h2></div><div className="search"><Search size={17}/><input placeholder="ابحث عن منتج..." value={search} onChange={e => setSearch(e.target.value)}/></div></div><div className="chips">{categoriesForView.map(c => <button key={c} className={category === c ? 'selected' : ''} onClick={() => setCategory(c)}>{c}</button>)}</div>
      <div className="products">{filtered.map(p => <article className="product" key={p.id}><div className="product-img">{mainMedia(p) ? <img src={mainMedia(p)} alt={p.name}/> : <div className="image-placeholder"><span>YAKOOT</span><Package size={40}/></div>}<button className="heart" onClick={() => setFavorites(f => f.includes(p.id) ? f.filter(x => x !== p.id) : [...f, p.id])}><Heart size={17} fill={favorites.includes(p.id) ? 'currentColor' : 'none'}/></button></div><div className="product-info"><small>{p.category}</small><h3>{p.name}</h3><div className="price">{money(p.price)}{Number(p.oldPrice || p.old_price) > Number(p.price) && <del>{money(p.oldPrice || p.old_price)}</del>}</div><div className="meta">{p.sizes && <span>المقاسات: {p.sizes}</span>}<span>متاح: {p.stock ?? '—'}</span></div><button className="add" disabled={!Number(p.stock)} onClick={() => addToCart(p)}>{Number(p.stock) ? 'أضف للسلة' : 'نفد المخزون'} <Plus size={16}/></button></div></article>)}</div>{filtered.length === 0 && <p className="empty">لا توجد منتجات مطابقة</p>}</section></>}
    {page === 'cart' && <main className="panel"><h2>سلة التسوق</h2>{!cart.length ? <p className="empty">السلة فارغة حاليًا.</p> : <><div className="cart-list">{cart.map(i => <div className="cart-row" key={i.id}><div className="mini-img">{(i.image || i.image_url) ? <img src={i.image || i.image_url} alt={i.name}/> : <span>Y</span>}</div><div className="grow"><b>{i.name}</b><small>{money(i.price)}</small><div className="stepper"><button onClick={() => changeQty(i.id, -1)}><Minus size={14}/></button>{i.qty}<button onClick={() => changeQty(i.id, 1)}><Plus size={14}/></button></div></div><button className="icon-btn" onClick={() => removeFromCart(i.id)}><Trash2 size={17}/></button></div>)}</div><div className="total"><span>الإجمالي</span><strong>{money(total)}</strong></div><button className="gold wide" onClick={() => setCheckout(true)}>إتمام الطلب</button></>}</main>}
    {page === 'admin' && <main className="admin"><div className="admin-head"><div><small>CONTROL CENTER</small><h2>لوحة الإدارة</h2></div>{session && <button className="outline" onClick={logout}><LogOut size={16}/> خروج</button>}</div>
      {!session ? <form className="login" onSubmit={login}><LogIn size={28}/><h3>تسجيل دخول الإدارة</h3><p>استخدم حساب الإدارة المعتمد.</p><input type="email" placeholder="البريد الإلكتروني" value={email} onChange={e => setEmail(e.target.value)} required/><input type="password" placeholder="كلمة المرور" value={password} onChange={e => setPassword(e.target.value)} required/><button className="gold wide" disabled={busy}>{busy ? 'جارٍ...' : 'دخول'}</button><button type="button" className="text-button" onClick={sendRecovery}>نسيت كلمة المرور؟ إرسال رابط استعادة</button></form>
      : recoveryMode ? <form className="login" onSubmit={updatePassword}><LockKeyhole size={28}/><h3>تعيين كلمة مرور جديدة</h3><input type="password" placeholder="كلمة المرور الجديدة (8 أحرف على الأقل)" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength={8}/><button className="gold wide" disabled={busy}>{busy ? 'جارٍ...' : 'تحديث كلمة المرور'}</button></form>
      : !isAdmin ? <div className="login"><LockKeyhole size={30}/><h3>الحساب غير مصرح له</h3><p>تسجيل الدخول وحده لا يمنح صلاحية الإدارة. يجب إضافة الحساب في جدول yakoot_admins.</p><button className="outline wide" onClick={logout}>خروج</button></div>
      : <><div className="admin-tabs"><button className={adminTab === 'products' ? 'sel' : ''} onClick={() => setAdminTab('products')}><Package size={16}/> المنتجات</button><button className={adminTab === 'orders' ? 'sel' : ''} onClick={() => setAdminTab('orders')}><ClipboardList size={16}/> الطلبات ({orders.length})</button></div>
      {adminTab === 'products' ? <><form className="product-form" onSubmit={saveProduct}><h3>{editing ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h3><div className="fields"><input placeholder="اسم المنتج" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} required/><input placeholder="القسم" value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value })}/><input type="number" placeholder="السعر" value={draft.price} onChange={e => setDraft({ ...draft, price: e.target.value })} required/><input type="number" placeholder="السعر قبل الخصم" value={draft.oldPrice} onChange={e => setDraft({ ...draft, oldPrice: e.target.value })}/><input type="number" placeholder="إجمالي المخزون" value={draft.stock} onChange={e => setDraft({ ...draft, stock: e.target.value })}/><input placeholder="المقاسات (افصل بفاصلة)" value={draft.sizes} onChange={e => setDraft({ ...draft, sizes: e.target.value })}/><input placeholder="الألوان (افصل بفاصلة)" value={draft.colors} onChange={e => setDraft({ ...draft, colors: e.target.value })}/><textarea className="full" placeholder="وصف المنتج" value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })}/><label className="media-picker full"><Upload size={18}/> اختر صور أو فيديو من الهاتف<input type="file" accept="image/*,video/*" multiple onChange={e => setMediaFiles(Array.from(e.target.files || []))}/></label><div className="picked-files full">{mediaFiles.length ? mediaFiles.map((f, i) => <span key={`${f.name}-${i}`}>{f.name}</span>) : <small>يمكن اختيار أكثر من ملف مرة واحدة. {editing ? 'الملفات الجديدة ستضاف للملفات الحالية.' : 'سيتم رفع الملفات بعد حفظ المنتج.'}</small>}</div><label className="check-row full"><input type="checkbox" checked={draft.isFeatured} onChange={e => setDraft({ ...draft, isFeatured: e.target.checked })}/> منتج مميز</label></div><div className="form-actions"><button className="gold" type="submit" disabled={busy}><Plus size={16}/>{busy ? 'جارٍ الحفظ...' : editing ? 'حفظ التعديل' : 'حفظ المنتج'}</button>{editing && <button type="button" className="outline" onClick={() => { setEditing(null); setDraft(emptyDraft); setMediaFiles([]); }}>إلغاء</button>}</div></form>
      <div className="admin-products"><h3>المنتجات ({products.length})</h3>{products.map(p => <div className="admin-product" key={p.id}><div className="mini-img">{mainMedia(p) ? <img src={mainMedia(p)} alt={p.name}/> : <span>Y</span>}</div><div className="grow"><b>{p.name}</b><small>{money(p.price)} · المخزون {p.stock || 0} · ملفات {p.media?.length || 0}</small>{p.media?.length > 0 && <div className="media-thumb-row">{p.media.map(m => <div className="media-thumb" key={m.id}>{m.media_type === 'video' ? <Video size={16}/> : <img src={m.media_url} alt=""/>}<button title="حذف الملف" onClick={() => deleteMedia(m)}><X size={13}/></button></div>)}</div>}</div><button className="outline" onClick={() => editProduct(p)}>تعديل</button><button className="icon-btn" onClick={() => deleteProduct(p.id)}><Trash2 size={16}/></button></div>)}</div></> : <div className="orders"><h3>الطلبات ({orders.length})</h3>{orders.length === 0 ? <p className="empty">لا توجد طلبات بعد</p> : orders.map(o => <div className="order" key={o.id}><div><b>{o.customer_name}</b><small>{o.phone} · {o.governorate} / {o.city}</small><small>{o.address}</small><strong>{money(o.total)}</strong></div><select value={o.order_status || 'new'} onChange={e => updateOrder(o.id, e.target.value)}><option value="new">جديد</option><option value="processing">قيد التجهيز</option><option value="shipped">تم الشحن</option><option value="delivered">تم التسليم</option><option value="cancelled">ملغي</option></select></div>)}</div>}</>}</main>}
    <footer><b>YAKOOT STORE</b><span>© 2026 · اختيارات تليق بك</span></footer>
    {notice && <div className="toast" onClick={() => setNotice('')}>{notice}<button>×</button></div>}
    {checkout && <div className="modal-back"><form className="checkout" onSubmit={submitOrder}><button type="button" className="close" onClick={() => setCheckout(false)}>×</button><h2>بيانات الطلب</h2><p>الإجمالي: <b>{money(total)}</b></p><div className="fields"><input placeholder="الاسم بالكامل" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required/><input placeholder="رقم الهاتف" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required/><input placeholder="رقم إضافي (اختياري)" value={form.phone2} onChange={e => setForm({ ...form, phone2: e.target.value })}/><input placeholder="المحافظة" value={form.governorate} onChange={e => setForm({ ...form, governorate: e.target.value })} required/><input placeholder="المدينة / المنطقة" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} required/><textarea className="full" placeholder="العنوان بالتفصيل" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} required/><textarea className="full" placeholder="ملاحظات (اختياري)" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}/></div><button className="gold wide" disabled={busy}>{busy ? 'جارٍ إرسال الطلب...' : 'تأكيد الطلب · دفع عند الاستلام'}</button></form></div>}
  </div>;
}


createRoot(document.getElementById('root')).render(<App />);
