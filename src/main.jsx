import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import {
  ShoppingBag, ShoppingCart, Search, Heart, Plus, Minus, Trash2, ArrowRight, Package,
  LogIn, LogOut, LayoutDashboard, Store, ClipboardList, Video, X, Upload, Download,
  LockKeyhole, Settings, Tags, Save, ImagePlus, RefreshCw
} from 'lucide-react';
import './style.css';
import { registerSW } from 'virtual:pwa-register';
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const sb = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
const mediaBucket = 'yakoot-products';
const localProductsKey = 'yakoot_products_local_v2';
const localOrdersKey = 'yakoot_orders_local_v2';
const customerCartKey = 'yakoot_customer_cart_v2';
const guestAccessTokenKey = 'yakoot_guest_access_token_v1';

const getGuestAccessToken = () => {
  let token = localStorage.getItem(guestAccessTokenKey);

  if (!token) {
    token = crypto.randomUUID();
    localStorage.setItem(guestAccessTokenKey, token);
  }

  return token;
};
const favoritesKey = 'yakoot_customer_favorites_v1';
console.log('رابط المتجر:', window.location.origin);
const localSettingsKey = 'yakoot_store_settings_v1';
const money = v => `${Number(v || 0).toLocaleString('ar-EG')} ج.م`;
const slugify = value => String(value || '').trim().toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || `item-${Date.now()}`;
const localRead = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const getProductSizes = p => {
  const chart = p.size_chart || {};

  const sizes = chart.sizes || p.sizes || '';

  return String(sizes)
    .split(/[/,،]/)
    .map(s => s.trim())
    .filter(Boolean);
};
const getProductColors = p =>
  [...new Set(
    String(p.colors || '')
      .split(/[,،/]/)
      .map(c => c.trim())
      .filter(c => c && c !== 'متعدد')
  )];

const getProductImages = p => {
  const images = (p.media || [])
    .filter(m => m.media_type !== 'video')
    .map(m => m.media_url)
    .filter(Boolean);

  return images.length ? images : (p.image ? [p.image] : []);
};
const fileSafeName = name => String(name || 'file').replace(/[^\p{L}\p{N}._-]+/gu, '-');
const defaultSettings = {
  store_name: 'YAKOOT STORE',
  whatsapp: '',
  instagram: '',
  instagram_url: '',
  phone: '',
  vodafone_cash: '',
  instapay: '',
  bank_details: '',
  shipping_fee: '0',
  payment_methods: 'cash_on_delivery,vodafone_cash,instapay,bank_transfer',
intro_video_url: ''
};
const getShippingFee = governorate => {
  const name = String(governorate || '')
    .trim()
    .replace(/^محافظة\s*/u, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, '');

  if (!name) return null;

  if (name === 'القاهره') return 65;

  if (name === 'الجيزه') return 75;

  const shipping130 = [
    'جنوبسيناء', 'شرمالشيخ', 'البحرالاحمر',
    'الغردقه', 'الوادىالجديد', 'الواديالجديد',
    'مطروح', 'مرسىمطروح', 'شمالسيناء'
  ];

  if (shipping130.includes(name)) return 130;

  const shipping90 = [
    'السويس', 'بورسعيد',
    'الفيوم', 'بنىسويف', 'بني سويف',
    'المنيا', 'اسيوط', 'سوهاج',
    'قنا', 'الاقصر', 'اسوان'
  ];

  if (shipping90.includes(name)) return 90;

  const shipping75 = [
    'الاسكندريه', 'البحيره', 'كفرالشيخ',
    'الغربيه', 'المنوفيه', 'الدقهليه',
    'دمياط', 'الشرقيه', 'القليوبيه'
  ];

  if (shipping75.includes(name)) return 75;

  return null;
};
function App() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [receiptUrls, setReceiptUrls] = useState({});
  const [customerOrders, setCustomerOrders] = useState([]);
  const [customerAccounts, setCustomerAccounts] = useState([]);
  const [customerProfile, setCustomerProfile] = useState(null);
  const [pointsToUse, setPointsToUse] = useState(0);
  const [accountMode, setAccountMode] = useState('register');
  const [customerAccountOpen, setCustomerAccountOpen] = useState(true);
const [registerData, setRegisterData] = useState({
  full_name: '',
  phone: '',
  pin: '',
  invite_code: ''
});
const [registerBusy, setRegisterBusy] = useState(false);
  const [loginData, setLoginData] = useState({
  phone: '',
  pin: ''
});
const [loginBusy, setLoginBusy] = useState(false);
const [registerMessage, setRegisterMessage] = useState('');
const [customerSearch, setCustomerSearch] = useState('');
const [customerBusy, setCustomerBusy] = useState(false);
const [customerDraft, setCustomerDraft] = useState({
  full_name: '',
  phone: '',
  points: 0
});
  const [categories, setCategories] = useState([]);
  const [cart, setCart] = useState(() => {
  const savedCart = localRead(customerCartKey, []);
  return Array.isArray(savedCart) ? savedCart : [];
});

useEffect(() => {
  try {
    localStorage.setItem(customerCartKey, JSON.stringify(cart));
  } catch (error) {
    console.error('خطأ في حفظ عربة التسوق:', error);
  }
}, [cart]);
  useEffect(() => {
  console.log('بيانات عربة التسوق المحفوظة:', localStorage.getItem(customerCartKey));
}, [cart]);
  const [selectedSizes, setSelectedSizes] = useState({});
const [selectedColors, setSelectedColors] = useState({});
const [selectedImages, setSelectedImages] = useState({});
  const [galleryProduct, setGalleryProduct] = useState(null);
const [galleryIndex, setGalleryIndex] = useState(0);
  const [galleryTouchStart, setGalleryTouchStart] = useState(null);
const [expandedDetails, setExpandedDetails] = useState({});
  const [productReviews, setProductReviews] = useState({});
const [reviewRatings, setReviewRatings] = useState({});
const [reviewComments, setReviewComments] = useState({});
const [reviewBusy, setReviewBusy] = useState({});
const [trackingNumber, setTrackingNumber] = useState('');
const [trackingPhone, setTrackingPhone] = useState('');
const [trackingResult, setTrackingResult] = useState(null);
const [trackingBusy, setTrackingBusy] = useState(false);
  const [favorites, setFavorites] = useState(() => {
  const saved = localRead(favoritesKey, []);
  return Array.isArray(saved) ? saved : [];
});

useEffect(() => {
  localStorage.setItem(favoritesKey, JSON.stringify(favorites));
}, [favorites]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('الكل');
  const [minPrice, setMinPrice] = useState('');
const [maxPrice, setMaxPrice] = useState('');
const [sizeFilter, setSizeFilter] = useState('');
const [colorFilter, setColorFilter] = useState('');
  const [page, setPage] = useState('store');
  const featuredSlides = [
  {
    id: '58920d11-477e-418c-af66-5ae4506c1506',
    path: '58920d11-477e-418c-af66-5ae4506c1506/file_0000000013ec82108a16bd0c7a393486.png'
  },
  {
    id: 'f237b66d-0c77-45dd-a137-01ea16047f88',
    path: 'f237b66d-0c77-45dd-a137-01ea16047f88/file_000000002cac81f49d5d7b19db4a8ec1.png'
  },
  {
    id: '7ac3fd3d-29fe-4d51-bbcf-4c552de5e0a9',
    path: '7ac3fd3d-29fe-4d51-bbcf-4c552de5e0a9/file_00000000c5988210b5cec14d08e88f4c.png'
  },
  {
    id: '2225d6e7-c5cc-4166-86a2-fa8536e21d99',
    path: '2225d6e7-c5cc-4166-86a2-fa8536e21d99/file_00000000ede88210b4ab03cd2bcb42cc.png'
  }
];
  const [showFeatured, setShowFeatured] = useState(false);
const [featuredIndex, setFeaturedIndex] = useState(0);

useEffect(() => {
  const startTimer = setTimeout(() => {
    setShowFeatured(true);
  }, 5000);

  return () => clearTimeout(startTimer);
}, []);

useEffect(() => {
  if (!showFeatured) return;

  const slideTimer = setInterval(() => {
    setFeaturedIndex(index => (index + 1) % featuredSlides.length);
  }, 4000);

  return () => clearInterval(slideTimer);
}, [showFeatured]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
const [showInstallHelp, setShowInstallHelp] = useState(false);

useEffect(() => {
  const handleInstallAvailable = (event) => {
    event.preventDefault();
    setInstallPrompt(event);
  };

  const handleInstalled = () => {
    setInstallPrompt(null);
    setShowInstallHelp(false);
  };

  window.addEventListener('beforeinstallprompt', handleInstallAvailable);
  window.addEventListener('appinstalled', handleInstalled);

  return () => {
    window.removeEventListener('beforeinstallprompt', handleInstallAvailable);
    window.removeEventListener('appinstalled', handleInstalled);
  };
}, []);

const handleInstallApp = async () => {
  if (!installPrompt) {
    setShowInstallHelp(true);
    return;
  }

  installPrompt.prompt();
  await installPrompt.userChoice;
  setInstallPrompt(null);
};
  const [adminTab, setAdminTab] = useState('products');
  const [adminReviews, setAdminReviews] = useState([]);
const [adminReviewsBusy, setAdminReviewsBusy] = useState(false);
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
  const [welcomeMessage, setWelcomeMessage] = useState('');
  const [form, setForm] = useState(() => {
  const saved = localStorage.getItem('yakoot_customer_data');

  if (saved) {
    try {
      return {
        name: '',
        phone: '',
        phone2: '',
        governorate: '',
        city: '',
        address: '',
        notes: '',
        payment_method: 'cash_on_delivery',
        ...JSON.parse(saved),
      };
    } catch {
      // في حالة وجود بيانات محفوظة غير صالحة
    }
  }

  return {
    name: '',
    phone: '',
    phone2: '',
    governorate: '',
    city: '',
    address: '',
    notes: '',
    payment_method: 'cash_on_delivery'
  };
});
  const [paymentReceipt, setPaymentReceipt] = useState(null);
useEffect(() => {
  const customerData = {
    name: form.name,
    phone: form.phone,
    phone2: form.phone2,
    governorate: form.governorate,
    city: form.city,
    address: form.address,
  };

  localStorage.setItem(
    'yakoot_customer_data',
    JSON.stringify(customerData)
  );
}, [
  form.name,
  form.phone,
  form.phone2,
  form.governorate,
  form.city,
  form.address
]);

useEffect(() => {
  const saved = localStorage.getItem('yakoot_customer_data');

  if (!saved) return;

  try {
    const customer = JSON.parse(saved);

    if (!customer.name) return;

    setWelcomeMessage(`مرحبًا ${customer.name}، نورت ياقوت ستور ❤️`);

    const timer = setTimeout(() => {
      setWelcomeMessage('');
    }, 5000);

    return () => clearTimeout(timer);
  } catch {
    // تجاهل البيانات غير الصالحة
  }
}, []);

  const [editing, setEditing] = useState(null);
  const [categoryDraft, setCategoryDraft] = useState('');
const [editingCategory, setEditingCategory] = useState(null);
const [parentCategoryDraft, setParentCategoryDraft] = useState('');
  const [settings, setSettings] = useState(defaultSettings);
  const [draftSettings, setDraftSettings] = useState(defaultSettings);
  const emptyDraft = {
  name: '',
  category: 'ترينجات',
  price: '',
  oldPrice: '',
  stock: '',
  sizes: '',
  colors: '',
  description: '',
  isFeatured: false,
isRecommended: false,
badge: ''
};
  const [draft, setDraft] = useState(emptyDraft);
  const notify = msg => setNotice(msg);

  const normalizeProduct = p => {
  const variants = p.product_variants || [];
  const media = (p.product_media || []).slice()
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

  const sizeChart = p.size_chart || {};

  const variantSizes = variants
    .map(v => v.size)
    .filter(size => size && size !== 'متعدد');

  const sizes = Array.isArray(sizeChart.sizes)
    ? sizeChart.sizes.join(',')
    : (sizeChart.sizes || p.sizes || variantSizes.join(','));

  return {
    ...p,
    category: p.categories?.name || p.category || 'منتجات',
    category_id: p.category_id || null,
    parent_category_id: p.categories?.parent_id || null,
    stock: variants.reduce((sum, v) => sum + Number(v.stock || 0), 0),
    sizes,
    colors: sizeChart.colors || p.colors || '',
    image: media[0]?.media_url || p.media_urls?.[0] || p.image || '',
    media,
    oldPrice: p.old_price || p.oldPrice || 0
  };
};

  const loadSettings = async () => {
    if (!sb) {
      const saved = localRead(localSettingsKey, defaultSettings);
      setSettings({ ...defaultSettings, ...saved });
      setDraftSettings({ ...defaultSettings, ...saved });
      return;
    }
    const { data, error } = await sb.from('store_settings').select('key,value');
    if (error) {
      notify(`تعذر تحميل إعدادات المتجر: ${error.message}`);
      return;
    }
    const values = { ...defaultSettings };
    (data || []).forEach(row => { values[row.key] = row.value ?? ''; });
    setSettings(values);
    setDraftSettings(values);
  };
const loadCustomerOrders = async () => {
  if (!sb) {
    setCustomerOrders([]);
    return;
  }

  const accessToken = customerProfile?.access_token;

  const { data, error } = accessToken
    ? await sb.rpc('get_yakoot_customer_orders', {
        p_access_token: accessToken
      })
    : await sb.rpc('get_yakoot_guest_orders', {
        p_guest_access_token: getGuestAccessToken()
      });

  if (error) {
    console.error('تعذر تحميل الطلبات:', error);
    return;
  }

  setCustomerOrders(Array.isArray(data) ? data : []);
};

useEffect(() => {
  if (page !== 'cart') return;

  loadCustomerOrders();

  const timer = setInterval(() => {
    loadCustomerOrders();
  }, 15000);
return () => clearInterval(timer);
}, [page, customerProfile?.access_token]);
  const loadData = async () => {
    if (!sb) {
      setProducts(localRead(localProductsKey, []));
      setOrders(localRead(localOrdersKey, []));
      const localCats = [...new Set(localRead(localProductsKey, []).map(p => p.category).filter(Boolean))]
        .map((name, i) => ({ id: `local-${i}`, name }));
      setCategories(localCats);
      return true;
    }
    const requests = [
      sb.from('products').select('*, categories(id,name,parent_id), product_media(*), product_variants(*)')
        .order('created_at', { ascending: false }),
      sb.from('categories').select('id,name,is_active,parent_id').eq('is_active', true).order('name')
    ];
    if (isAdmin) requests.push(sb.from('orders').select('*').order('created_at', { ascending: false }));
    const results = await Promise.all(requests);
    const pr = results[0], cr = results[1], ord = results[2];
    if (pr.error) notify(`تعذر تحميل المنتجات: ${pr.error.message}`);
    if (cr.error) notify(`تعذر تحميل الأقسام: ${cr.error.message}`);
    if (ord?.error) notify(`تعذر تحميل الطلبات: ${ord.error.message}`);
    if (!pr.error) setProducts((pr.data || []).map(normalizeProduct));
    if (!cr.error) setCategories(cr.data || []);
  if (ord && !ord.error) {
  setOrders(ord.data || []);

  const urls = {};

  for (const order of ord.data || []) {
    if (!order.payment_receipt_path) continue;

    const { data, error } = await sb.storage
      .from('payment-receipts')
      .createSignedUrl(order.payment_receipt_path, 3600);

    if (!error && data?.signedUrl) {
      urls[order.id] = data.signedUrl;
    }
  }

  setReceiptUrls(urls);
}
    return !pr.error && !cr.error && (!ord || !ord.error);
  };
const loadCustomerAccounts = async () => {
  if (!sb || !isAdmin) return;

  setCustomerBusy(true);

  const { data, error } = await sb
    .from('customer_accounts')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    notify(`تعذر تحميل العملاء: ${error.message}`);
  } else {
    setCustomerAccounts(data || []);
  }

  setCustomerBusy(false);
};
  const registerCustomer = async () => {
  if (!sb || registerBusy) return;

  const full_name = registerData.full_name.trim();
  const phone = registerData.phone.trim();
  const pin = registerData.pin.trim();
const inviteCode = registerData.invite_code.trim().toUpperCase();
  if (full_name.length < 2) {
    setRegisterMessage('اكتب الاسم بشكل صحيح');
    return;
  }

  if (!/^01[0-9]{9}$/.test(phone)) {
    setRegisterMessage('اكتب رقم هاتف مصري صحيح');
    return;
  }

  if (!/^[0-9]{4}$/.test(pin)) {
    setRegisterMessage('الرقم السري يجب أن يكون 4 أرقام');
    return;
  }

  setRegisterBusy(true);
  setRegisterMessage('');

  const { data, error } = await sb.rpc(
    'register_yakoot_customer_secure',
    {
      p_full_name: full_name,
      p_phone: phone,
      p_pin: pin
    }
  );

  setRegisterBusy(false);

  if (error) {
    setRegisterMessage(error.message.includes('مسجل')
      ? 'رقم الهاتف مسجل بالفعل'
      : `تعذر إنشاء الحساب: ${error.message}`);
    return;
  }

  const account = Array.isArray(data) ? data[0] : data;

  if (!account?.access_token) {
    setRegisterMessage('تم التسجيل لكن تعذر استلام بيانات الحساب');
    return;
  }

  localStorage.setItem(
    'yakoot_customer_access',
    account.access_token
  );

  setCustomerProfile({
    full_name,
    phone,
    points: account.points,
    invite_code: account.invite_code,
    access_token: account.access_token
  });
let inviteMessage = 'تم إنشاء حسابك بنجاح! حصلت على 5 نقاط 🎉';

if (inviteCode) {
  const { error: inviteError } = await sb.rpc(
    'apply_yakoot_invite',
    {
      p_access_token: account.access_token,
      p_invite_code: inviteCode
    }
  );

  if (inviteError) {
    inviteMessage += ` لكن تعذر تطبيق كود الدعوة: ${inviteError.message}`;
  } else {
    inviteMessage += ' وتمت إضافة 5 نقاط لصاحب الدعوة 🎁';
  }
}
  setRegisterData({
  full_name: '',
  phone: '',
  pin: '',
  invite_code: ''
});
  setRegisterMessage(inviteMessage);
};
  const loginCustomer = async () => {
  if (!sb || loginBusy) return;

  const phone = loginData.phone.trim();
  const pin = loginData.pin.trim();

  if (!/^01[0-9]{9}$/.test(phone) || !/^[0-9]{4}$/.test(pin)) {
    setRegisterMessage('تأكد من رقم الهاتف والرقم السري');
    return;
  }

  setLoginBusy(true);
  setRegisterMessage('');

  const { data, error } = await sb.rpc(
    'login_yakoot_customer_secure',
    {
      p_phone: phone,
      p_pin: pin
    }
  );

  setLoginBusy(false);

  if (error || !data || !data.length) {
    setRegisterMessage('رقم الهاتف أو الرقم السري غير صحيح');
    return;
  }

  const account = Array.isArray(data) ? data[0] : data;

  localStorage.setItem(
    'yakoot_customer_access',
    account.access_token
  );

  setCustomerProfile({
    full_name: account.full_name,
    phone,
    points: account.points,
    invite_code: account.invite_code,
    access_token: account.access_token
  });

  setLoginData({ phone: '', pin: '' });
  setRegisterMessage('تم تسجيل الدخول بنجاح 🎉');
};
  useEffect(() => {
    const restoreCustomer = async () => {
      if (!sb) return;

      const accessToken = localStorage.getItem('yakoot_customer_access');
      if (!accessToken) return;

      const { data, error } = await sb.rpc(
        'get_yakoot_customer_profile',
        { p_access_token: accessToken }
      );

      if (error) {
        console.error('تعذر استعادة حساب العميل:', error.message);
        return;
      }

      const account = Array.isArray(data) ? data[0] : data;

      if (!account) {
        localStorage.removeItem('yakoot_customer_access');
        setCustomerProfile(null);
        return;
      }

      setCustomerProfile({
        ...account,
        access_token: accessToken
      });
    };

    restoreCustomer();
  }, []);
useEffect(() => {
  const accessToken = localStorage.getItem('yakoot_customer_access');

  if (!sb || !accessToken) return;

  let active = true;

  const restoreCustomer = async () => {
    const { data, error } = await sb.rpc(
      'get_yakoot_customer_profile',
      { p_access_token: accessToken }
    );

    if (!active || error || !data) return;

    setCustomerProfile({
      ...data,
      access_token: accessToken
    });
  };

  restoreCustomer();

  return () => {
    active = false;
  };
}, []);
  const changeCustomerPoints = async (customer, amount) => {
  if (!sb || !isAdmin) return;

  const newPoints = Number(customer.points || 0) + amount;

  if (newPoints < 0) {
    return notify('لا يمكن أن يكون رصيد النقاط أقل من صفر.');
  }

  setCustomerBusy(true);

  const { error } = await sb
    .from('customer_accounts')
    .update({ points: newPoints })
    .eq('id', customer.id);

  if (error) {
    notify(`تعذر تعديل النقاط: ${error.message}`);
  } else {
    notify('تم تعديل النقاط بنجاح.');
    await loadCustomerAccounts();
  }

  setCustomerBusy(false);
};
  useEffect(() => {
    loadData();
    loadSettings();
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') { setRecoveryMode(true); setPage('admin'); }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
  if (isAdmin) {
    loadData();
    loadCustomerAccounts();
  }
}, [isAdmin]);
  useEffect(() => { if (!sb) localStorage.setItem(localProductsKey, JSON.stringify(products)); }, [products]);
  useEffect(() => { if (!sb) localStorage.setItem(localOrdersKey, JSON.stringify(orders)); }, [orders]);
  useEffect(() => {
    let cancelled = false;
    const checkAdmin = async () => {
      if (!sb || !session?.user?.id) {
        if (!cancelled) setIsAdmin(false);
        return;
      }
      const { data, error } = await sb.from('yakoot_admins')
        .select('user_id').eq('user_id', session.user.id).limit(1);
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
useEffect(() => {
  let cancelled = false;

  const restoreCustomer = async () => {
    if (!sb) return;

    const accessToken = localStorage.getItem('yakoot_customer_access');
    if (!accessToken) return;

    const { data, error } = await sb.rpc(
      'get_yakoot_customer_profile',
      { p_access_token: accessToken }
    );

    if (cancelled) return;

    if (error) {
      if (error.message.includes('مفتاح الوصول غير صحيح')) {
        localStorage.removeItem('yakoot_customer_access');
      }
      return;
    }

    if (data) {
      setCustomerProfile({
        ...data,
        access_token: accessToken
      });
    }
  };

  restoreCustomer();

  return () => {
    cancelled = true;
  };
}, []);
  const categoriesForView = useMemo(() => [
    'الكل', ...new Set([...categories.map(c => c.name), ...products.map(p => p.category)].filter(Boolean))
  ], [categories, products]);
  const selectedCategory = categories.find(c => c.name === category);
const mainCategories = categories.filter(c => !c.parent_id);
const filtered = products.filter(p => {
  if (p.is_active === false) return false;

  const mainCategory = categories.find(
    c => !c.parent_id && c.name === category
  );

  const matchesCategory =
    category === 'الكل' ||
    p.category === category ||
    p.category_id === mainCategory?.id ||
    p.parent_category_id === mainCategory?.id;

  const normalizeSearch = value =>
  String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ');

const searchText = normalizeSearch(search);

const matchesSearch = !searchText ||
  normalizeSearch(
    `${p.name || ''} ${p.category || ''} ${p.description || ''} ${p.sizes || ''} ${p.colors || ''}`
  ).includes(searchText);

const price = Number(p.price || 0);

const matchesMinPrice =
  minPrice === '' || price >= Number(minPrice);

const matchesMaxPrice =
  maxPrice === '' || price <= Number(maxPrice);

const sizes = String(p.sizes || '')
  .split(/[\/,،]/)
  .map(x => x.trim().toLowerCase())
  .filter(Boolean);

const colors = String(p.colors || '')
  .split(/[\/,،]/)
  .map(x => x.trim().toLowerCase())
  .filter(Boolean);

const matchesSize =
  !sizeFilter || sizes.includes(sizeFilter.toLowerCase());

const matchesColor =
  !colorFilter || colors.includes(colorFilter.toLowerCase());
  return matchesCategory && matchesSearch &&
    matchesMinPrice && matchesMaxPrice &&
    matchesSize && matchesColor;
});
  const total = cart.reduce((sum, item) => sum + Number(item.price || 0) * item.qty, 0);
const shippingFee = getShippingFee(form.governorate);

const availablePoints = Number(customerProfile?.points || 0);

const pointsDiscount = customerProfile
  ? Math.min(
      Math.max(0, Number(pointsToUse) || 0),
      availablePoints,
      Math.floor(total)
    )
  : 0;

const grandTotal = total - pointsDiscount + (shippingFee ?? 0);
  const addToCart = (p, size, color) => {
  if (!size) return notify('من فضلك اختر المقاس أولًا.');
  if (!color) return notify('من فضلك اختر اللون أولًا.');

  const cartKey = `${p.id}::${color}::${size}`;

  setCart(current => {
    const found = current.find(item => item.cartKey === cartKey);

    if (found) {
      const productQty = current
        .filter(item => item.id === p.id)
        .reduce((sum, item) => sum + item.qty, 0);

      if (productQty >= Number(p.stock || 0)) {
        notify('الكمية المطلوبة غير متاحة في المخزون.');
        return current;
      }

      return current.map(item =>
        item.cartKey === cartKey
          ? { ...item, qty: item.qty + 1 }
          : item
      );
    }

    if (Number(p.stock || 0) < 1) {
      notify('المنتج غير متاح حاليًا في المخزون.');
      return current;
    }

    return [...current, {
      id: p.id,
      name: p.name,
      price: Number(p.price || 0),
      image: p.image || p.images?.[0] || '',
      images: p.images || [],
      size,
      color,
      cartKey,
      qty: 1,
      stock: Number(p.stock || 0)
    }];
  });

  notify(`تمت إضافة ${p.name} - ${color} - ${size} لعربة التسوق.`);
};
const removeFromCart = cartKey =>
  setCart(current => current.filter(item => item.cartKey !== cartKey));

const changeQty = (cartKey, amount) => {
  const item = cart.find(x => x.cartKey === cartKey);
  if (!item) return;

  if (amount > 0) {
    const productQty = cart
      .filter(x => x.id === item.id)
      .reduce((sum, x) => sum + x.qty, 0);

    if (productQty >= Number(item.stock || 0)) {
      return notify('وصلت للكمية المتاحة من المنتج.');
    }
  }

  setCart(current => current.map(x =>
    x.cartKey === cartKey
      ? { ...x, qty: Math.max(1, x.qty + amount) }
      : x
  ));
};

  const getCategoryId = async name => {
    const existing = categories.find(c => c.name === name);
    if (existing) return existing.id;
    if (!sb) return null;
    const { data, error } = await sb.from('categories')
      .insert({ name, slug: `${slugify(draft.name)}-${Date.now()}`, is_active: true }).select('id').single();
    if (error) throw error;
    return data.id;
  };

  const uploadMedia = async (productId, files) => {
    if (!sb || !files?.length) return [];
    const inserted = [];
    for (const [index, file] of files.entries()) {
      if (!file?.type || (!file.type.startsWith('image/') && !file.type.startsWith('video/'))) {
        throw new Error(`نوع الملف غير مدعوم: ${file?.name || 'ملف غير معروف'}`);
      }
      const maxBytes = file.type.startsWith('video/') ? 80 * 1024 * 1024 : 15 * 1024 * 1024;
      if (file.size > maxBytes) throw new Error(`حجم الملف ${file.name} أكبر من الحد المسموح.`);
      const type = file.type.startsWith('video/') ? 'video' : 'image';
      const path = `${productId}/${Date.now()}-${crypto.randomUUID()}-${fileSafeName(file.name)}`;
      const { error: uploadError } = await sb.storage.from(mediaBucket).upload(path, file, {
        cacheControl: '3600', upsert: false, contentType: file.type
      });
      if (uploadError) throw new Error(`فشل رفع ${file.name}: ${uploadError.message}`);
      const { data: publicData } = sb.storage.from(mediaBucket).getPublicUrl(path);
      const { error: rowError } = await sb.from('product_media').insert({
        product_id: productId, media_url: publicData.publicUrl,
        media_type: type, sort_order: index
      });
      if (rowError) throw new Error(`تم رفع الملف لكن تعذر ربطه بالمنتج: ${rowError.message}`);
      inserted.push(publicData.publicUrl);
    }
    return inserted;
  };

  const saveProduct = async e => {
    e?.preventDefault();
    if (!draft.name.trim()) return notify('اكتب اسم المنتج أولًا.');
    if (sb && !isAdmin) return notify('حسابك غير مسموح له بإدارة المنتجات.');
    setBusy(true);
    try {
      const categoryId = await getCategoryId(draft.category.trim() || 'منتجات');
      const dbProduct = {
        name: draft.name.trim(), slug: slugify(draft.name), description: draft.description || '',
        category_id: categoryId, price: Number(draft.price || 0),
        old_price: Number(draft.oldPrice || 0),
        discount_percent: draft.oldPrice && Number(draft.oldPrice) > Number(draft.price)
          ? Math.round((Number(draft.oldPrice) - Number(draft.price)) / Number(draft.oldPrice) * 100) : 0,
        is_featured: !!draft.isFeatured,
is_recommended: !!draft.isRecommended,
is_active: true,
        size_chart: { sizes: draft.sizes, colors: draft.colors },
badge: draft.badge || ''
      };
      let productId;
      if (sb) {
        let result;
        if (editing) result = await sb.from('products').update(dbProduct).eq('id', editing).select('id').single();
        else result = await sb.from('products').insert(dbProduct).select('id').single();
        if (result.error) throw result.error;
        productId = result.data.id;
        if (editing) {
          const { error } = await sb.from('product_variants').delete().eq('product_id', productId);
          if (error) throw error;
        }
        const { error: variantError } = await sb.from('product_variants').insert({
          product_id: productId, color: draft.colors || 'متعدد',
          size: draft.sizes || 'متعدد', stock: Number(draft.stock || 0), sku: null
        });
        if (variantError) throw variantError;
        if (mediaFiles.length) await uploadMedia(productId, mediaFiles);
      } else {
        const product = {
          ...dbProduct, id: editing || crypto.randomUUID(), category: draft.category,
          stock: Number(draft.stock || 0), sizes: draft.sizes, colors: draft.colors,
          image: editing ? (products.find(p => p.id === editing)?.image || '') : '',
          media: editing ? (products.find(p => p.id === editing)?.media || []) : []
        };
        productId = product.id;
        setProducts(prev => editing ? prev.map(p => p.id === editing ? product : p) : [product, ...prev]);
      }
      await loadData();
      setDraft(emptyDraft); setEditing(null); setMediaFiles([]);
      notify('تم حفظ المنتج بنجاح.');
    } catch (err) {
      notify(`تعذر حفظ المنتج: ${err.message || err}`);
    } finally { setBusy(false); }
  };

  const editProduct = p => {
    setEditing(p.id);
    setDraft({
      name: p.name || '', category: p.category || 'ترينجات', price: p.price || '',
      oldPrice: p.oldPrice || p.old_price || '', stock: p.stock || 0,
      sizes: p.sizes || '', colors: p.colors || '', description: p.description || '',
      isFeatured: !!p.is_featured,
isRecommended: !!p.is_recommended,
badge: p.badge || ''
    });
    setMediaFiles([]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deleteProduct = async id => {
    if (!confirm('حذف المنتج نهائيًا؟')) return;
    if (sb && !isAdmin) return notify('حسابك غير مسموح له بإدارة المنتجات.');
    if (sb) {
      const product = products.find(p => p.id === id);
      if (product?.media?.length) {
        const prefix = `/storage/v1/object/public/${mediaBucket}/`;
        const paths = product.media.map(m => m.media_url.split(prefix)[1]).filter(Boolean)
          .map(path => decodeURIComponent(path));
        if (paths.length) await sb.storage.from(mediaBucket).remove(paths);
      }
      const { error } = await sb.from('products').delete().eq('id', id);
      if (error) return notify(`تعذر حذف المنتج: ${error.message}`);
      await loadData();
    } else setProducts(prev => prev.filter(p => p.id !== id));
  };

  const deleteMedia = async mediaItem => {
    if (!sb || !isAdmin) return notify('لازم تكون مسجل كمدير لحذف الصور.');
    if (!confirm('حذف الملف من المنتج؟')) return;
    const prefix = `/storage/v1/object/public/${mediaBucket}/`;
    const path = mediaItem.media_url.split(prefix)[1];
    if (path) {
      const { error } = await sb.storage.from(mediaBucket).remove([decodeURIComponent(path)]);
      if (error) return notify(error.message);
    }
    const { error } = await sb.from('product_media').delete().eq('id', mediaItem.id);
    if (error) notify(error.message);
    else { await loadData(); notify('تم حذف الملف.'); }
  };
  const submitOrder = async e => {
    e.preventDefault();
    if (!cart.length) return;
    if (shippingFee === null) {
  return notify('من فضلك اكتب اسم محافظة صحيحة لحساب مصاريف الشحن.');
}
    if (!form.name.trim() || !form.phone.trim() || !form.governorate.trim() ||
        !form.city.trim() || !form.address.trim()) return notify('من فضلك أكمل بيانات الطلب.');
    setBusy(true);
    try {
      const customerId = crypto.randomUUID();
      const orderId = crypto.randomUUID();
      const orderNumber = `YK-${Date.now().toString().slice(-8)}`;
      const orderItems = cart.map(item => ({
        order_id: orderId, product_id: item.id, product_name: item.name,
        color: item.color || 'متعدد', size: item.size || 'مقاس موحد', quantity: item.qty, unit_price: Number(item.price),
        line_total: Number(item.price) * item.qty
      }));
      if (sb) {
        const { data: savedOrder, error: orderError } = await sb.rpc('create_yakoot_order', {
      p_customer: {
  id: customerId,
  full_name: form.name.trim(),
  phone: form.phone.trim(),
  second_phone: form.phone2 || null,
  governorate: form.governorate.trim(),
  city: form.city.trim(),
  address: form.address.trim(),
  access_token: customerProfile?.access_token || null,
  guest_access_token: customerProfile?.access_token
    ? null
    : getGuestAccessToken()
},
p_order: {
            id: orderId, order_number: orderNumber, customer_id: customerId,
            customer_name: form.name.trim(), phone: form.phone.trim(),
            second_phone: form.phone2 || null, governorate: form.governorate.trim(),
            city: form.city.trim(), address: form.address.trim(),
            payment_method: form.payment_method, payment_status: 'pending',
            order_status: 'new', subtotal: total, shipping_fee: shippingFee,
            total: grandTotal, customer_notes: form.notes || null
          },
          p_items: orderItems
        });
        if (orderError) throw new Error(`تعذر تسجيل الطلب: ${orderError.message}`);
        if (!savedOrder) throw new Error('لم يتم تأكيد الطلب من قاعدة البيانات.');
        if (
  paymentReceipt &&
  ['vodafone_cash', 'instapay'].includes(form.payment_method)
) {
  const uploadData = new FormData();
  uploadData.append('order_id', orderId);
  uploadData.append(
    customerProfile?.access_token
      ? 'access_token'
      : 'guest_access_token',
    customerProfile?.access_token || getGuestAccessToken()
  );
  uploadData.append('file', paymentReceipt);

  const { data: uploadResult, error: uploadError } =
    await sb.functions.invoke('upload-payment-receipt', {
      body: uploadData
    });

  if (uploadError || !uploadResult?.success) {
  console.error('فشل رفع إيصال التحويل:', uploadError || uploadResult?.error);
  notify(`تم تسجيل طلبك برقم ${orderNumber}، لكن تعذر رفع الإيصال. برجاء التواصل معنا لإرساله.`);
  setCheckout(false);
  setBusy(false);
  return;
}
}
      } else {
        setOrders(prev => [{
          id: orderId, order_number: orderNumber, customer_name: form.name,
          phone: form.phone, governorate: form.governorate, city: form.city,
          address: form.address, total: grandTotal, order_status: 'new',
          created_at: new Date().toISOString(), items: orderItems
        }, ...prev]);
      }
      
      setCheckout(false);
      setPaymentReceipt(null);
      setForm(prev => ({
  ...prev,
  notes: '',
  payment_method: 'cash_on_delivery'
}));
      await loadData();
      notify(`تم تسجيل طلبك بنجاح. رقم الطلب: ${orderNumber}`);
    } catch (err) {
      notify(`تعذر تسجيل الطلب: ${err.message || err}`);
    } finally { setBusy(false); }
  };
const trackOrder = async () => {
  if (!trackingNumber.trim() || !trackingPhone.trim()) {
    return notify('اكتب رقم الطلب ورقم الهاتف.');
  }

  if (!sb) return notify('الاتصال بقاعدة البيانات غير متاح.');

  setTrackingBusy(true);
  setTrackingResult(null);

  try {
    const { data, error } = await sb.rpc('track_yakoot_order', {
      p_order_number: trackingNumber.trim(),
      p_phone: trackingPhone.trim()
    });

    if (error) throw error;

    if (!data?.found) {
      notify('لم يتم العثور على طلب بهذه البيانات.');
    } else {
      setTrackingResult(data);
    }
  } catch (err) {
    notify(`تعذر متابعة الطلب: ${err.message || err}`);
  } finally {
    setTrackingBusy(false);
  }
};
  const saveCategories = async e => {
    e?.preventDefault();
    const name = categoryDraft.trim();
    if (!name) return notify('اكتب اسم القسم.');
    if (!isAdmin && sb) return notify('غير مسموح.');
    setBusy(true);
    try {
      if (sb) {
        const query = editingCategory
  ? sb.from('categories').update({
      name,
      slug: slugify(name),
      is_active: true,
      parent_id: parentCategoryDraft || null
    }).eq('id', editingCategory)
  : sb.from('categories').insert({
      name,
      slug: slugify(name),
      is_active: true,
      parent_id: parentCategoryDraft || null
    });
        const { error } = await query;
        if (error) throw error;
      } else {
        setCategories(prev => editingCategory
  ? prev.map(c => c.id === editingCategory
      ? { ...c, name, parent_id: parentCategoryDraft || null }
      : c)
  : [...prev, {
      id: `local-${Date.now()}`,
      name,
      parent_id: parentCategoryDraft || null
    }]);
      }
      setCategoryDraft('');
setEditingCategory(null);
setParentCategoryDraft('');
      await loadData(); notify('تم حفظ القسم.');
    } catch (err) { notify(`تعذر حفظ القسم: ${err.message || err}`); }
    finally { setBusy(false); }
  };

  const removeCategory = async id => {
    if (!confirm('حذف القسم؟ المنتجات الموجودة به لن تُحذف.')) return;
    if (sb) {
      const { error } = await sb.from('categories').update({ is_active: false }).eq('id', id);
      if (error) return notify(`تعذر حذف القسم: ${error.message}`);
    }
    setCategories(prev => prev.filter(c => c.id !== id));
    await loadData();
  };

  const saveStoreSettings = async e => {
    e.preventDefault();
    if (sb && !isAdmin) return notify('غير مسموح.');
    if (!String(draftSettings.payment_methods || '').split(',').filter(Boolean).length) return notify('اختر طريقة دفع واحدة على الأقل.');
    setBusy(true);
    try {
      if (sb) {
        const rows = Object.entries(draftSettings).map(([key, value]) => ({ key, value: String(value ?? '') }));
        const { error } = await sb.from('store_settings').upsert(rows, { onConflict: 'key' });
        if (error) throw error;
      } else localStorage.setItem(localSettingsKey, JSON.stringify(draftSettings));
      setSettings({ ...draftSettings }); notify('تم حفظ إعدادات المتجر.');
    } catch (err) { notify(`تعذر حفظ الإعدادات: ${err.message || err}`); }
    finally { setBusy(false); }
  };

  const login = async e => {
    e.preventDefault();
    if (!sb) return notify('إعدادات Supabase غير موجودة.');
    setBusy(true);
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) notify(error.message);
    else { setSession(data.session); setPage('admin'); notify('تم تسجيل الدخول.'); }
  };
  const sendRecovery = async () => {
    if (!sb || !email.trim()) return notify('اكتب البريد الإلكتروني أولًا.');
    setBusy(true);
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/` });
    setBusy(false);
    notify(error ? error.message : 'تم إرسال رابط استعادة كلمة المرور إلى بريدك.');
  };
  const updatePassword = async e => {
    e.preventDefault();
    if (newPassword.length < 8) return notify('كلمة المرور الجديدة لازم تكون 8 أحرف على الأقل.');
    setBusy(true);
    const { error } = await sb.auth.updateUser({ password: newPassword });
    setBusy(false);
    if (error) notify(error.message);
    else { setRecoveryMode(false); setNewPassword(''); notify('تم تحديث كلمة المرور.'); }
  };
  const logout = async () => {
    if (sb) await sb.auth.signOut();
    setSession(null); setIsAdmin(false); setPage('store');
  };
  
const updateOrder = async (id, status) => {
  if (sb) {
    if (!isAdmin) return notify('غير مسموح.');

    const { error } = await sb
      .from('orders')
      .update({ order_status: status })
      .eq('id', id);

    if (error) return notify(error.message);

    await loadData();
    notify('تم تحديث حالة الطلب.');
  } else {
    setOrders(prev =>
      prev.map(order =>
        order.id === id
          ? { ...order, order_status: status }
          : order
      )
    );

    notify('تم تحديث حالة الطلب.');
  }
};
const updatePaymentStatus = async (id, status) => {
  if (!sb || !isAdmin) return notify('غير مسموح.');

  const { error } = await sb
    .from('orders')
    .update({ payment_status: status })
    .eq('id', id);

  if (error) return notify(error.message);

  await loadData();
  notify(
    status === 'paid'
      ? 'تم تأكيد الدفع بنجاح.'
      : 'تم رفض إيصال التحويل.'
  );
};
const deleteOrder = async id => {
  if (!isAdmin && sb) {
    return notify('غير مسموح بحذف الطلبات.');
  }

  if (!confirm('هل أنت متأكد من حذف هذا الطلب نهائيًا؟')) {
    return;
  }

  setBusy(true);

  try {
    if (sb) {
      // حذف تفاصيل الطلب أولًا
      const { error: itemsError } = await sb
        .from('order_items')
        .delete()
        .eq('order_id', id);

      if (itemsError) throw itemsError;

      // حذف الطلب
      const { error: orderError } = await sb
        .from('orders')
        .delete()
        .eq('id', id);

      if (orderError) throw orderError;

      await loadData();
    } else {
      setOrders(prev => prev.filter(order => order.id !== id));
    }

    notify('تم حذف الطلب بنجاح.');
  } catch (err) {
    notify(`تعذر حذف الطلب: ${err.message || err}`);
  } finally {
    setBusy(false);
  }
};
  const adminOpen = () => { setPage('admin'); setAdminTab('products'); };
  const mainMedia = p =>
  selectedImages[p.id] || getProductImages(p)[0] || '';
  const enabledPayments = String(settings.payment_methods ?? defaultSettings.payment_methods).split(',').filter(Boolean);
  const draftEnabledPayments = String(draftSettings.payment_methods ?? defaultSettings.payment_methods).split(',').filter(Boolean);

const loadProductReviews = async () => {
  if (!sb) return;

  const { data, error } = await sb.rpc(
    'get_yakoot_product_reviews'
  );

  if (error) {
    console.error('تعذر تحميل التقييمات:', error);
    return;
  }

  const grouped = {};

  (data || []).forEach(review => {
    if (!grouped[review.product_id]) {
      grouped[review.product_id] = [];
    }

    grouped[review.product_id].push({
      id: review.review_id,
      rating: review.rating,
      comment: review.comment,
      customer_name: review.customer_name,
      created_at: review.created_at
    });
  });

  setProductReviews(grouped);
};
const loadAdminReviews = async () => {
  if (!sb || !isAdmin) return;

  setAdminReviewsBusy(true);

  const { data, error } = await sb.rpc(
    'get_yakoot_admin_product_reviews'
  );

  if (error) {
    notify(`تعذر تحميل التقييمات: ${error.message}`);
  } else {
    setAdminReviews(data || []);
  }

  setAdminReviewsBusy(false);
};

const moderateReview = async (reviewId, status) => {
  if (!sb || !isAdmin) return;

  setAdminReviewsBusy(true);

  const { error } = await sb.rpc(
    'moderate_yakoot_product_review',
    {
      p_review_id: reviewId,
      p_status: status
    }
  );

  if (error) {
    notify(`تعذر تحديث التقييم: ${error.message}`);
  } else {
    notify(status === 'approved'
      ? 'تم اعتماد التقييم بنجاح.'
      : 'تم رفض التقييم.');

    await loadAdminReviews();
    await loadProductReviews();
  }

  setAdminReviewsBusy(false);
};
useEffect(() => {
  loadProductReviews();
}, []);


const submitProductReview = async productId => {
  const rating = Number(reviewRatings[productId]);
  const comment = reviewComments[productId] || '';
  const accessToken = customerProfile?.access_token;

  if (!accessToken) {
    alert('سجل دخولك أولاً لإضافة تقييم');
    return;
  }

  if (!rating || rating < 1 || rating > 5) {
    alert('اختر عدد النجوم أولاً');
    return;
  }

  setReviewBusy(prev => ({ ...prev, [productId]: true }));

  const { error } = await sb.rpc(
    'submit_yakoot_product_review',
    {
      p_access_token: accessToken,
      p_product_id: productId,
      p_rating: rating,
      p_comment: comment
    }
  );

  setReviewBusy(prev => ({ ...prev, [productId]: false }));

  if (error) {
    alert(error.message || 'تعذر إرسال التقييم');
    return;
  }

  alert('تم إرسال تقييمك بنجاح، وسيظهر بعد المراجعة');

  setReviewRatings(prev => ({ ...prev, [productId]: '' }));
  setReviewComments(prev => ({ ...prev, [productId]: '' }));
};
  return <div className="app">
  {welcomeMessage && (
    <div className="welcome-toast">
      {welcomeMessage}
    </div>
  )}

  <header className="site-header">
      <div className="brand"><span className="brandmark">Y</span><div><b>YAKOOT</b><small>STORE</small></div></div>
      <nav>
        <button className={page === 'store' ? 'active' : ''} onClick={() => setPage('store')}><Store size={16}/> المتجر</button>
        <button className={page === 'cart' ? 'active' : ''} onClick={() => setPage('cart')}><ShoppingCart size={19} strokeWidth={1.8}/> عربة تسوق <em>{cart.reduce((s, x) => s + x.qty, 0)}</em></button>
        <button className={page === 'admin' ? 'active' : ''} onClick={adminOpen}><LayoutDashboard size={16}/> الإدارة</button>
<button
  className={page === 'tracking' ? 'active' : ''}
  onClick={() => setPage('tracking')}
>
  <Package size={16}/> متابعة الطلب
</button>

<button
  type="button"
  className="install-app-button"
  onClick={handleInstallApp}
>
  <Download size={16}/> تنزيل التطبيق
</button>
      </nav>
    </header>
{galleryProduct && (() => {
  const images = getProductImages(galleryProduct);

  if (!images.length) return null;

  const closeGallery = () => {
    setGalleryProduct(null);
    setGalleryIndex(0);
  };

  const changeImage = direction => {
    setGalleryIndex(prev =>
      (prev + direction + images.length) % images.length
    );
  };

  return (
    <div
      className="gallery-overlay"
      onClick={closeGallery}
      onTouchStart={e =>
        setGalleryTouchStart(e.touches[0].clientX)
      }
      onTouchEnd={e => {
        if (galleryTouchStart === null) return;

        const distance =
          e.changedTouches[0].clientX - galleryTouchStart;

        if (Math.abs(distance) > 45) {
          changeImage(distance > 0 ? -1 : 1);
        }

        setGalleryTouchStart(null);
      }}
    >
      <div
        className="gallery-content"
        onClick={e => e.stopPropagation()}
      >
        <button
          type="button"
          className="gallery-close"
          onClick={closeGallery}
        >
          ✕
        </button>

        <div className="gallery-description">
          <h2>{galleryProduct.name}</h2>
          <p>{galleryProduct.description || 'لا توجد تفاصيل إضافية لهذا المنتج.'}</p>
        </div>

        <div className="gallery-image-area">
          {images.length > 1 && (
            <button
              type="button"
              className="gallery-arrow"
              onClick={() => changeImage(-1)}
            >
              ‹
            </button>
          )}

          <img
            src={images[galleryIndex]}
            alt={galleryProduct.name}
          />

          {images.length > 1 && (
            <button
              type="button"
              className="gallery-arrow"
              onClick={() => changeImage(1)}
            >
              ›
            </button>
          )}
        </div>

        <div className="gallery-counter">
          {galleryIndex + 1} / {images.length}
        </div>

        <div className="gallery-dots">
          {images.map((url, index) => (
            <button
              type="button"
              key={`${galleryProduct.id}-${index}`}
              className={galleryIndex === index ? 'active' : ''}
              onClick={() => setGalleryIndex(index)}
              aria-label={`الصورة ${index + 1}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
})()}
    {page === 'store' && <>
      {!showFeatured ? (
  <section className="hero">
    <div className="hero-copy">
      <span className="eyebrow">YAKOOT COLLECTION</span>
      <h1>
        اختار
        <br />
        <span>استايلك</span>
      </h1>
      <p>اكتشف قطع مختارة بتصميم مميز وراحة تناسب يومك.</p>
      <button
        className="gold"
        onClick={() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })}
      >
        تسوق المجموعة <ArrowRight size={17}/>
      </button>
    </div>
    <div className="hero-symbol">Y<span>✦</span></div>
  </section>
) : (
  <section className="hero featured-hero">
    {(() => {
      const slide = featuredSlides[featuredIndex];
      const imageUrl = sb.storage
        .from(mediaBucket)
        .getPublicUrl(slide.path).data.publicUrl;

      return (
        <button
          type="button"
          className="featured-slide"
          onClick={() => {
            setSearch('');
            setCategory('الكل');
            document.getElementById(`product-${slide.id}`)
              ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }}
        >
          <img src={imageUrl} alt="YAKOOT COLLECTION" />
        </button>
      );
    })()}

    <div className="featured-dots">
      {featuredSlides.map((slide, index) => (
        <button
          key={slide.id}
          type="button"
          className={featuredIndex === index ? 'active' : ''}
          onClick={() => setFeaturedIndex(index)}
          aria-label={`الصورة ${index + 1}`}
        />
      ))}
    </div>
  </section>
)}
  {settings.intro_video_url && (
  <section className="intro-video-section">
    <div className="intro-video-heading">
      <small>DISCOVER YAKOOT</small>
      <h2>اكتشف مميزات YAKOOT STORE</h2>
      <p>كل اللي تحتاج تعرفه عن تجربة التسوق في ياقوت ستور.</p>
    </div>
    <div className="intro-video-frame">
      <iframe
  src={settings.intro_video_url}
  title="YAKOOT STORE Introduction"
  width="100%"
  height="430"
  style={{ border: 0 }}
  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
  allowFullScreen
/>
    </div>
  </section>
)}
<section className="recommended-section">
  <h2>مقترحة لك</h2>

  <div className="recommended-list">
    {products
      .filter(p => p.is_active !== false && p.is_recommended === true)
.slice(0, 8)
      .map(p => (
        <div
          className="recommended-item"
          key={p.id}
          onClick={() => {
            setCategory('الكل');
            setSearch('');
            setMinPrice('');
            setMaxPrice('');
            setSizeFilter('');
            setColorFilter('');
            setExpandedDetails(prev => ({
              ...prev,
              [p.id]: true
            }));
            setTimeout(() => {
              document.getElementById(`product-${p.id}`)
                ?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'center'
                });
            }, 300);
          }}
        >
          {mainMedia(p) && (
            <img src={mainMedia(p)} alt={p.name}/>
          )}
          <h4>{p.name}</h4>
          <strong>{money(p.price)}</strong>
        </div>
      ))}
  </div>
</section>
<section id="catalog" className="catalog">
        <div className="section-head"><div><small>OUR PRODUCTS</small><h2>تسوق المنتجات</h2></div>
          <div className="search"><Search size={17}/><input placeholder="ابحث عن منتج..." value={search} onChange={e => setSearch(e.target.value)}/></div>
        </div>


<div className="category-icons">
  {mainCategories.map(c => {
    const name = c.name.trim();

    const isMen = name.includes('رجالي');
    const isWomen = name.includes('حريم');
    const isKids = name.includes('أطفال') || name.includes('اطفال');

    const imageSrc = isMen
      ? '/yakoot-men-luxury.png'
      : isWomen
      ? '/yakoot-women-luxury.png'
      : isKids
      ? '/yakoot-kids-luxury.png'
      : null;

    return (
      <button
        type="button"
        key={c.id}
        className={category === c.name ? 'selected' : ''}
        onClick={() => setCategory(c.name)}
      >
        {imageSrc ? (
          <img src={imageSrc} alt={c.name} />
        ) : (
          <b>{c.name}</b>
        )}
      </button>
    );
  })}
</div>
<div className="product-filters">

  <select
    value={category}
    onChange={e => setCategory(e.target.value)}
  >
    <option value="الكل">كل الأقسام</option>
        {mainCategories.map(c => (
      <option key={c.id} value={c.name}>
        {c.name}
      </option>
    ))}
  </select>

  <input
    type="number"
    placeholder="أقل سعر"
    value={minPrice}
    onChange={e => setMinPrice(e.target.value)}
  />

  <input
    type="number"
    placeholder="أعلى سعر"
    value={maxPrice}
    onChange={e => setMaxPrice(e.target.value)}
  />

  <select
    value={sizeFilter}
    onChange={e => setSizeFilter(e.target.value)}
  >
    <option value="">كل المقاسات</option>
    {[...new Set(products.flatMap(p =>
      String(p.sizes || '').split(/[\/,،]/)
        .map(x => x.trim()).filter(Boolean)
    ))].map(size => (
      <option key={size} value={size}>{size}</option>
    ))}
  </select>

  <select
    value={colorFilter}
    onChange={e => setColorFilter(e.target.value)}
  >
    <option value="">كل الألوان</option>
    {[...new Set(products.flatMap(p =>
      String(p.colors || '').split(/[\/,،]/)
        .map(x => x.trim()).filter(Boolean)
    ))].map(color => (
      <option key={color} value={color}>{color}</option>
    ))}
  </select>

  <button
    type="button"
    onClick={() => {
      setCategory('الكل');
      setMinPrice('');
      setMaxPrice('');
      setSizeFilter('');
      setColorFilter('');
    }}
  >
    مسح الفلاتر
  </button>

</div>


{categories.some(c => c.parent_id === categories.find(p => p.name === category)?.id) && (
  <div className="chips">
    {categories
      .filter(c => c.parent_id === categories.find(p => p.name === category)?.id)
      .map(c => (
        <button
          key={c.id}
          className={category === c.name ? 'selected' : ''}
          onClick={() => setCategory(c.name)}
        >
          {c.name}
        </button>
      ))}
  </div>
)}

        <div className="products">{filtered.map(p => <article
  id={`product-${p.id}`}
  className="product"
  key={p.id}
>
          <div className="product-img">
  {mainMedia(p) ? (
    <img
  src={mainMedia(p)}
  alt={p.name}
  onClick={() => {
    const images = getProductImages(p);
    setGalleryProduct(p);
    setGalleryIndex(Math.max(0, images.indexOf(mainMedia(p))));
  }}
  style={{ cursor: 'zoom-in' }}
/>
  ) : (
    <div className="image-placeholder">
      <span>YAKOOT</span>
      <Package size={40}/>
    </div>
  )}

  {Number(p.oldPrice || p.old_price) > Number(p.price) && (
    <span className="discount-badge">
      خصم {Math.round(
        ((Number(p.oldPrice || p.old_price) - Number(p.price)) /
        Number(p.oldPrice || p.old_price)) * 100
      )}%
    </span>
  )}
   {p.badge && (
  <span className={`product-badge ${
    p.badge === 'عرض خاص' ? 'special' :
    p.badge === 'الأكثر مبيعًا' ? 'bestseller' :
    'new'
  }`}>
    {p.badge}
  </span>
)}       
      <button className="heart" onClick={() => setFavorites(f => f.includes(p.id) ? f.filter(x => x !== p.id) : [...f, p.id])}><Heart size={17} fill={favorites.includes(p.id) ? 'currentColor' : 'none'}/></button>
          </div>
          {getProductImages(p).length > 1 && (

  <div className="media-thumb-row">  
    {getProductImages(p).map((url, index) => (  
      <button  
        type="button"  
        className="media-thumb"  
        key={`${p.id}-${index}`}  
        onClick={() =>  
          setSelectedImages(prev => ({  
            ...prev,  
            [p.id]: url  
          }))  
        }  
      >  
        <img src={url} alt={`${p.name} - صورة ${index + 1}`} />  
      </button>  
    ))}  
  </div>  
)}
  <div className="product-info"><small>{p.category}</small><h3>{p.name}</h3>
            <div className="price">
  {money(p.price)}
  <span>
    <del>{money(p.oldPrice || p.old_price)}</del>
  </span>
</div>
            <div className="meta">
  {p.sizes && <span>المقاسات: {p.sizes}</span>}
  <span>متاح: {p.stock ?? '—'}</span>
</div>
    <button
  type="button"
  className="details-toggle"
  onClick={() =>
    setExpandedDetails(prev => ({
      ...prev,
      [p.id]: !prev[p.id]
    }))
  }
>
  <span>تفاصيل المنتج</span>
  <span>{expandedDetails[p.id] ? '−' : '+'}</span>
</button>

{expandedDetails[p.id] && (
  <div className="product-details">
    {p.description?.trim()
      ? p.description
      : 'لا توجد تفاصيل إضافية لهذا المنتج.'}

    <div className="product-reviews">
      <h4>⭐ تقييمات العملاء</h4>

      {(productReviews[p.id] || []).length === 0 ? (
        <p>لا توجد تقييمات معتمدة حتى الآن.</p>
      ) : (
        (productReviews[p.id] || []).map(review => (
          <div className="review-item" key={review.id}>
            
<div className="review-customer">
  👤 {review.customer_name}
</div>

<div className="review-stars">
  {'★'.repeat(review.rating)}
  {'☆'.repeat(5 - review.rating)}
</div>

{review.comment && <p>{review.comment}</p>}

          </div>
        ))
      )}

      <div className="add-review">
        <h4>أضف تقييمك للمنتج</h4>

        <div className="review-stars">
          {[1, 2, 3, 4, 5].map(star => (
            <button
              type="button"
              key={star}
              onClick={() =>
                setReviewRatings(prev => ({
                  ...prev,
                  [p.id]: star
                }))
              }
            >
              {star <= (reviewRatings[p.id] || 0) ? '★' : '☆'}
            </button>
          ))}
        </div>

        <textarea
          placeholder="اكتب تعليقك (اختياري)"
          value={reviewComments[p.id] || ''}
          onChange={e =>
            setReviewComments(prev => ({
              ...prev,
              [p.id]: e.target.value
            }))
          }
        />

        <button
          type="button"
          disabled={reviewBusy[p.id]}
          onClick={() => submitProductReview(p.id)}
        >
          {reviewBusy[p.id] ? 'جاري الإرسال...' : 'إرسال التقييم'}
        </button>
      </div>
    </div>
  </div>
)}

{getProductSizes(p).length > 0 && (
  <select
    className="size-select"
    value={selectedSizes[p.id] || ''}
    onChange={e =>
      setSelectedSizes(prev => ({
        ...prev,
        [p.id]: e.target.value
      }))
    }
  >
    <option value="">اختر المقاس</option>
    {getProductSizes(p).map(size => (
      <option key={size} value={size}>{size}</option>
    ))}
  </select>
)}
{getProductColors(p).length > 0 && (
  <select
    className="size-select"
    value={selectedColors[p.id] || ''}
    onChange={e =>
      setSelectedColors(prev => ({
        ...prev,
        [p.id]: e.target.value
      }))
    }
  >
    <option value="">اختر اللون</option>
    {getProductColors(p).map(color => (
      <option key={color} value={color}>{color}</option>
    ))}
  </select>
)}
<button
  className="add"
  disabled={!Number(p.stock)}
  onClick={() =>
    addToCart(
      p,
      getProductSizes(p).length
        ? selectedSizes[p.id]
        : 'مقاس موحد',
      getProductColors(p).length
        ? selectedColors[p.id]
        : 'متعدد'
    )
  }
>
  {Number(p.stock) ? 'أضف للعربة' : 'نفد المخزون'}
  <Plus size={16}/>
</button>
          </div>
        </article>)}</div>
        {filtered.length === 0 && <p className="empty">لا توجد منتجات مطابقة</p>}
</section>
</>}
    
{page === 'account' && (
  <main className="panel customer-account-page">
    <h2>حسابك في ياقوت</h2>

    {!customerProfile ? (
      <section className="account-form">
        <h3>مرحبًا بك في YAKOOT STORE</h3>
        <div className="account-tabs">
          <button
            type="button"
            className={accountMode === 'register' ? 'gold' : ''}
            onClick={() => {
              setAccountMode('register');
              setRegisterMessage('');
            }}
          >
            إنشاء حساب جديد
          </button>
          <button
            type="button"
            className={accountMode === 'login' ? 'gold' : ''}
            onClick={() => {
              setAccountMode('login');
              setRegisterMessage('');
            }}
          >
            تسجيل الدخول
          </button>
        </div>

        {accountMode === 'register' ? (
          <>
            <input
              placeholder="الاسم بالكامل"
              value={registerData.full_name}
              onChange={e => setRegisterData({
                ...registerData,
                full_name: e.target.value
              })}
            />
            <input
              placeholder="رقم الهاتف"
              inputMode="numeric"
              value={registerData.phone}
              onChange={e => setRegisterData({
                ...registerData,
                phone: e.target.value
              })}
            />
            <input
              placeholder="رقم سري من 4 أرقام"
              type="password"
              maxLength={4}
              value={registerData.pin}
              onChange={e => setRegisterData({
                ...registerData,
                pin: e.target.value
              })}
            />
            <input
              placeholder="كود دعوة (اختياري)"
              value={registerData.invite_code}
              onChange={e => setRegisterData({
                ...registerData,
                invite_code: e.target.value
              })}
            />
            <button
              className="gold"
              type="button"
              onClick={registerCustomer}
              disabled={registerBusy}
            >
              {registerBusy ? 'جاري إنشاء الحساب...' : 'إنشاء حساب والحصول على 5 نقاط'}
            </button>
          </>
        ) : (
          <>
            <input
              placeholder="رقم الهاتف"
              inputMode="numeric"
              value={loginData.phone}
              onChange={e => setLoginData({
                ...loginData,
                phone: e.target.value
              })}
            />
            <input
              placeholder="الرقم السري"
              type="password"
              maxLength={4}
              value={loginData.pin}
              onChange={e => setLoginData({
                ...loginData,
                pin: e.target.value
              })}
            />
            <button
              className="gold"
              type="button"
              onClick={loginCustomer}
              disabled={loginBusy}
            >
              {loginBusy ? 'جارٍ تسجيل الدخول...' : 'تسجيل الدخول'}
            </button>
          </>
        )}

        {registerMessage && (
          <p className="account-message">{registerMessage}</p>
        )}
      </section>
    ) : (
      <>
        <section className="account-profile">
          <div className="account-avatar">Y</div>
          <h3>{customerProfile.full_name}</h3>
          <p>{customerProfile.phone}</p>
        </section>

        <section className="account-points">
          <h3>رصيد نقاطك</h3>
          <strong>{Number(customerProfile.points || 0)} نقطة</strong>
          <p>قيمة نقاطك: {money(Number(customerProfile.points || 0) * 2)}</p>
        </section>

        <section className="account-invite">
          <h3>كود الدعوة الخاص بك</h3>
          <strong>{customerProfile.invite_code || '—'}</strong>
          <button
            type="button"
            className="outline"
            onClick={() => {
              navigator.clipboard.writeText(customerProfile.invite_code || '');
              notify('تم نسخ كود الدعوة.');
            }}
          >
            نسخ كود الدعوة
          </button>
        </section>

        <section className="account-favorites">
          <h3>منتجاتك المفضلة ❤️</h3>
          <div className="products">
            {products
              .filter(p => favorites.includes(p.id))
              .map(p => (
                <article className="product" key={p.id}>
                  <div className="product-img">
                    {mainMedia(p) ? (
                      <img src={mainMedia(p)} alt={p.name} />
                    ) : (
                      <div className="image-placeholder">YAKOOT</div>
                    )}
                  </div>
                  <div className="product-info">
                    <h3>{p.name}</h3>
                    <div className="price">{money(p.price)}</div>
                    <button
                      className="outline"
                      onClick={() => setFavorites(current =>
                        current.filter(id => id !== p.id)
                      )}
                    >
                      إزالة من المفضلة
                    </button>
                  </div>
                </article>
              ))}
          </div>
          {favorites.filter(id => products.some(p => p.id === id)).length === 0 && (
            <p className="empty">لم تضف منتجات للمفضلة بعد.</p>
          )}
        </section>

        <section className="account-orders">
          <h3>مشترياتك وطلباتك</h3>
          <p>يمكنك متابعة طلباتك من صفحة متابعة الطلب باستخدام رقم الطلب ورقم الهاتف.</p>
          <button
            className="outline"
            onClick={() => setPage('tracking')}
          >
            متابعة طلباتي
          </button>
        </section>

        <button
          className="outline"
          type="button"
          onClick={() => {
            localStorage.removeItem('yakoot_customer_access');
            setCustomerProfile(null);
            setPage('store');
            setRegisterMessage('');
          }}
        >
          تسجيل الخروج
        </button>
      </>
    )}
  </main>
)}

{page === 'cart' && <main className="panel">
  <h2 className="cart-title">عربة التسوق</h2>

  {!cart.length ? (
    <p className="empty">عربة التسوق فارغة حاليًا.</p>
  ) : (
    <>
      <div className="cart-list">
        {cart.map(item => (
          <div className="cart-row" key={item.cartKey}>
            <div className="mini-img">
              {(item.image || item.image_url)
                ? <img src={item.image || item.image_url} alt={item.name}/>
                : <span>Y</span>}
            </div>

            <div className="grow">
              <b>{item.name}</b>
              <small>{money(item.price)}</small>
              <div className="stepper">
                <button onClick={() => changeQty(item.cartKey, -1)}>
                  <Minus size={14}/>
                </button>
                {item.qty}
                <button onClick={() => changeQty(item.cartKey, 1)}>
                  <Plus size={14}/>
                </button>
              </div>
            </div>

            <button className="icon-btn" onClick={() => removeFromCart(item.cartKey)}>
              <Trash2 size={17}/>
            </button>
          </div>
        ))}
      </div>

      <div className="total">
        <span>الشحن</span>
        <strong>يُحدد بعد إدخال المحافظة</strong>
      </div>
      <div className="total">
        <span>الشحن</span>
        <strong>{money(shippingFee)}</strong>
      </div>
      <div className="total">
        <span>الإجمالي</span>
        <strong>{money(grandTotal)}</strong>
      </div>

      <button className="gold wide" onClick={() => setCheckout(true)}>
        إتمام الطلب
      </button>
    </>
  )}

  <div className="customer-orders">
    <h2>طلباتي المؤكدة</h2>

    {customerOrders.length === 0 ? (
      <p className="empty">لا توجد طلبات مؤكدة حتى الآن.</p>
    ) : (
      customerOrders.map(order => {
        const statuses = [
          { value: 'new', label: 'جديد' },
          { value: 'processing', label: 'قيد التجهيز' },
          { value: 'shipped', label: 'تم الشحن' },
          { value: 'delivered', label: 'تم التسليم' },
          { value: 'cancelled', label: 'تم الإلغاء' }
        ];

        return (
          <article className="order-card" key={order.id}>
            <div className="order-heading">
              <b>طلب رقم: {order.order_number}</b>
              <strong>{money(order.total)}</strong>
            </div>

            <p>تاريخ الطلب: {new Date(order.created_at).toLocaleDateString('ar-EG')}</p>
            <div className="payment-status">
  <b>حالة الدفع: </b>
  {order.payment_status === 'paid' ? (
    <span>تم تأكيد الدفع بنجاح ✓</span>
  ) : order.payment_status === 'rejected' ? (
    <span>تم رفض الإيصال</span>
  ) : (
    <span>في انتظار مراجعة التحويل</span>
  )}
</div>

            <h4>حالة الطلب</h4>

            <div className="order-progress">
              {statuses.map(status => {
                const active = order.order_status === status.value;

                return (
                  <div className="order-status-step" key={status.value}>
                    <span className={`status-dot ${active ? 'active' : ''}`}>
                      {active ? '●' : ''}
                    </span>
                    <small>{status.label}</small>
                  </div>
                );
              })}
            </div>

            <div className="order-items">
              { (order.items || []).map((item, index) => (
                <div className="order-item" key={item.id || index}>
                  <span>{item.product_name}</span>
                  <small>
                    {item.color} - {item.size} × {item.quantity}
                  </small>
                </div>
              ))}
            </div>
          </article>
        );
      })
    )}
  </div>
</main>}
{page === 'favorites' && (
  <main className="panel">
    <h2>❤️ منتجات مهتم بيها</h2>

    {favorites.length === 0 ? (
      <p className="empty">لم تضف أي منتجات إلى المفضلة حتى الآن.</p>
    ) : (
        
      <div className="products">
        {products
          .filter(p => favorites.includes(p.id))
          .map(p => (
            <article className="product" key={p.id}>
              <div className="product-img">
                {mainMedia(p) ? (
                  <img src={mainMedia(p)} alt={p.name} />
                ) : (
                  <div className="image-placeholder">
                    <span>YAKOOT</span>
                    <Package size={40} />
                  </div>
                )}
              </div>

              <div className="product-info">
                <small>{p.category}</small>
                <h3>{p.name}</h3>
                <div className="price">{money(p.price)}</div>

                <button
                  className="outline"
                  onClick={() =>
                    setFavorites(current =>
                      current.filter(id => id !== p.id)
                    )
                  }
                >
                  <Heart size={16} /> إزالة من المهتم بها
                </button>
              </div>
            </article>
          ))}
      </div>
    )}
  </main>
)}
{page === 'tracking' && (
  <main className="panel">
    <h2>متابعة طلبك</h2>
    <p>اكتب رقم الطلب ورقم الموبايل المسجل عند الشراء.</p>

    <form
      onSubmit={e => {
        e.preventDefault();
        trackOrder();
      }}
      className="fields"
    >
      <input
        className="full"
        placeholder="رقم الطلب مثل YK-12345678"
        value={trackingNumber}
        onChange={e => setTrackingNumber(e.target.value)}
        required
      />

      <input
        className="full"
        placeholder="رقم الموبايل"
        value={trackingPhone}
        onChange={e => setTrackingPhone(e.target.value)}
        required
      />

      <button className="gold wide" disabled={trackingBusy}>
        {trackingBusy ? 'جارٍ البحث...' : 'عرض حالة الطلب'}
      </button>
    </form>

    {trackingResult && (
      <div className="order">
        <h3>طلب رقم: {trackingResult.order_number}</h3>

        <p>
          حالة الطلب:
          <strong>
            {{
              new: 'جديد',
              processing: 'قيد التجهيز',
              shipped: 'تم الشحن',
              delivered: 'تم التسليم',
              cancelled: 'ملغي'
            }[trackingResult.order_status] || trackingResult.order_status}
          </strong>
        </p>

        <p>الإجمالي: {money(trackingResult.total)}</p>

        <h4>المنتجات:</h4>

        {(trackingResult.items || []).map((item, index) => (
          <p key={index}>
            {item.product_name} - {item.color} - {item.size}
            {' '} × {item.quantity}
          </p>
        ))}

        <button
          className="outline"
          onClick={trackOrder}
          type="button"
          disabled={trackingBusy}
        >
          تحديث حالة الطلب
        </button>
      </div>
    )}
  </main>
)}


    {page === 'admin' && <main className="admin">
      <div className="admin-head"><div><small>CONTROL CENTER</small><h2>لوحة الإدارة</h2></div>
        {session && <button className="outline" onClick={logout}><LogOut size={16}/> خروج</button>}
      </div>
      {!session ? <form className="login" onSubmit={login}><LogIn size={28}/><h3>تسجيل دخول الإدارة</h3><p>استخدم حساب الإدارة المعتمد.</p>
        <input type="email" placeholder="البريد الإلكتروني" value={email} onChange={e => setEmail(e.target.value)} required/>
        <input type="password" placeholder="كلمة المرور" value={password} onChange={e => setPassword(e.target.value)} required/>
        <button className="gold wide" disabled={busy}>{busy ? 'جارٍ...' : 'دخول'}</button>
        <button type="button" className="text-button" onClick={sendRecovery}>نسيت كلمة المرور؟ إرسال رابط استعادة</button>
      </form> : recoveryMode ? <form className="login" onSubmit={updatePassword}><LockKeyhole size={28}/><h3>تعيين كلمة مرور جديدة</h3>
        <input type="password" placeholder="كلمة المرور الجديدة (8 أحرف على الأقل)" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength={8}/>
        <button className="gold wide" disabled={busy}>{busy ? 'جارٍ...' : 'تحديث كلمة المرور'}</button>
      </form> : !isAdmin ? <div className="login"><LockKeyhole size={30}/><h3>الحساب غير مصرح له</h3>
        <p>تسجيل الدخول وحده لا يمنح صلاحية الإدارة. يجب إضافة الحساب في جدول yakoot_admins.</p><button className="outline wide" onClick={logout}>خروج</button>
      </div> : <>
        <div className="admin-tabs">
          <button className={adminTab === 'products' ? 'sel' : ''} onClick={() => setAdminTab('products')}><Package size={16}/> المنتجات</button>
          <button className={adminTab === 'orders' ? 'sel' : ''} onClick={() => setAdminTab('orders')}><ClipboardList size={16}/> الطلبات ({orders.length})</button>
          <button className={adminTab === 'customers' ? 'sel' : ''} onClick={() => setAdminTab('customers')}><ShoppingBag size={16}/> العملاء والنقاط ({customerAccounts.length})</button>
          <button className={adminTab === 'categories' ? 'sel' : ''} onClick={() => setAdminTab('categories')}><Tags size={16}/> الأقسام</button>
          <button className={adminTab === 'settings' ? 'sel' : ''} onClick={() => setAdminTab('settings')}><Settings size={16}/> إعدادات المتجر</button>
          <button
  type="button"
  className={adminTab === 'reviews' ? 'sel' : ''}
  onClick={() => {
    setAdminTab('reviews');
    loadAdminReviews();
  }}
>
  التقييمات
</button>
        </div>

        {adminTab === 'products' && <>
          <form className="product-form" onSubmit={saveProduct}><h3>{editing ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h3>
            <div className="fields">
              <input placeholder="اسم المنتج" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} required/>
              <input placeholder="القسم" list="yakoot-categories" value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value })}/>
              <datalist id="yakoot-categories">{categories.map(c => <option key={c.id} value={c.name}/>)}</datalist>
              <input type="number" min="0" placeholder="السعر" value={draft.price} onChange={e => setDraft({ ...draft, price: e.target.value })} required/>
              <input type="number" min="0" placeholder="السعر قبل الخصم" value={draft.oldPrice} onChange={e => setDraft({ ...draft, oldPrice: e.target.value })}/>
              <input type="number" min="0" placeholder="إجمالي المخزون" value={draft.stock} onChange={e => setDraft({ ...draft, stock: e.target.value })}/>
              <input placeholder="المقاسات (افصل بفاصلة)" value={draft.sizes} onChange={e => setDraft({ ...draft, sizes: e.target.value })}/>
              <input placeholder="الألوان (افصل بفاصلة)" value={draft.colors} onChange={e => setDraft({ ...draft, colors: e.target.value })}/>
              <textarea className="full" placeholder="وصف المنتج" value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })}/>
              <select
  className="full"
  value={draft.badge || ''}
  onChange={e =>
    setDraft({ ...draft, badge: e.target.value })
  }
>
  <option value="">بدون شارة</option>
  <option value="وصل حديثًا">وصل حديثًا</option>
  <option value="الأكثر مبيعًا">الأكثر مبيعًا</option>
  <option value="عرض خاص">عرض خاص</option>
</select>
              <label className="media-picker full"><Upload size={18}/> اختر صور أو فيديو من الهاتف
                <input type="file" accept="image/*,video/*" multiple onChange={e => setMediaFiles(Array.from(e.target.files || []))}/>
              </label>
              <div className="picked-files full">{mediaFiles.length
                ? mediaFiles.map((file, i) => <span key={`${file.name}-${i}`}>{file.name}</span>)
                : <small>اختر ملفات جديدة لإضافتها إلى ملفات المنتج الحالية. الحد الأقصى للصورة 15MB والفيديو 80MB.</small>}
              </div>
              <label className="check-row full"><input type="checkbox" checked={draft.isFeatured} onChange={e => setDraft({ ...draft, isFeatured: e.target.checked })}/> منتج مميز</label>
              <label className="check-row full">
  <input
    type="checkbox"
    checked={draft.isRecommended}
    onChange={e => setDraft({ ...draft, isRecommended: e.target.checked })}
  />
  إظهار في قسم مقترحة لك
</label>
            </div>
            <div className="form-actions"><button className="gold" type="submit" disabled={busy}><Plus size={16}/>{busy ? 'جارٍ الحفظ...' : editing ? 'حفظ التعديل' : 'حفظ المنتج'}</button>
              {editing && <button type="button" className="outline" onClick={() => { setEditing(null); setDraft(emptyDraft); setMediaFiles([]); }}>إلغاء</button>}
            </div>
          </form>
          <div className="admin-products"><h3>المنتجات ({products.length})</h3>
            {products.map(p => <div className="admin-product" key={p.id}>
              <div className="mini-img">{mainMedia(p) ? <img src={mainMedia(p)} alt={p.name}/> : <span>Y</span>}</div>
              <div className="grow">
  <b>{p.name}</b>
<small>المقاسات: {p.sizes || 'غير محدد'}</small>
  <small>{money(p.price)}</small>
                {p.media?.length > 0 && <div className="media-thumb-row">{p.media.map(m => <div className="media-thumb" key={m.id}>
                  {m.media_type === 'video' ? <Video size={16}/> : <img src={m.media_url} alt=""/>}
                  <button title="حذف الملف" onClick={() => deleteMedia(m)}><X size={13}/></button>
                </div>)}</div>}
              </div>
              <button className="outline" onClick={() => editProduct(p)}>تعديل</button>
              <button className="icon-btn" onClick={() => deleteProduct(p.id)}><Trash2 size={16}/></button>
            </div>)}
          </div>
        </>}

     

{adminTab === 'orders' && (
  <div className="orders">
    <h3>الطلبات ({orders.length})</h3>

    {orders.length === 0 ? (
      <p className="empty">لا توجد طلبات بعد</p>
    ) : (
      orders.map(order => (
        <div className="order" key={order.id}>
          <div>
            <b>{order.customer_name}</b>

            <small>
              {order.order_number || order.id} · {order.phone} ·
              {order.governorate} / {order.city}
            </small>

            <small>{order.address}</small>
{receiptUrls[order.id] && (
  <div className="payment-receipt">
    <b>إيصال التحويل:</b>
    <a
      href={receiptUrls[order.id]}
      target="_blank"
      rel="noopener noreferrer"
    >
      <img
        src={receiptUrls[order.id]}
        alt="إيصال تحويل العميل"
        style={{ width: '180px', display: 'block', marginTop: '8px', borderRadius: '8px' }}
      />
    </a>
  </div>
)}
            <div className="payment-status">
  <b>حالة الدفع: </b>
  {order.payment_status === 'paid' ? (
    <span>تم تأكيد الدفع ✓</span>
  ) : order.payment_status === 'rejected' ? (
    <span>تم رفض الإيصال</span>
  ) : (
    <span>في انتظار مراجعة التحويل</span>
  )}
</div>
            {order.payment_receipt_path && order.payment_status === 'pending' && (
  <div className="payment-review">
    <button
      type="button"
      disabled={busy}
      onClick={() => updatePaymentStatus(order.id, 'paid')}
    >
      تأكيد الدفع
    </button>

    <button
      type="button"
      disabled={busy}
      onClick={() => updatePaymentStatus(order.id, 'rejected')}
    >
      رفض الإيصال
    </button>
  </div>
)}
            <strong>{money(order.total)}</strong>
          </div>

          <div className="order-actions">
            <select
              value={order.order_status || 'new'}
              onChange={e => updateOrder(order.id, e.target.value)}
            >
              <option value="new">جديد</option>
              <option value="processing">قيد التجهيز</option>
              <option value="shipped">تم الشحن</option>
              <option value="delivered">تم التسليم</option>
              <option value="cancelled">ملغي</option>
            </select>

            <button
              type="button"
              className="delete-order-btn"
              disabled={busy}
              onClick={() => deleteOrder(order.id)}
            >
              <Trash2 size={18} />
              حذف الطلب
            </button>
          </div>
        </div>
      ))
    )}
  </div>
)}
{adminTab === 'customers' && (
  <div className="orders">
    <h3>العملاء والنقاط ({customerAccounts.length})</h3>
<input
  type="text"
  placeholder="ابحث بالاسم أو رقم الهاتف..."
  value={customerSearch}
  onChange={e => setCustomerSearch(e.target.value)}
/>
    {customerBusy ? (
      <p className="empty">جاري تحميل العملاء...</p>
    ) : customerAccounts.length === 0 ? (
      <p className="empty">لا يوجد عملاء مسجلون بعد</p>
    ) : (
      customerAccounts
  .filter(customer =>
    customer.full_name.toLowerCase().includes(customerSearch.toLowerCase()) ||
    customer.phone.includes(customerSearch)
  )
  .map(customer => (
        <div className="order" key={customer.id}>
          <div>
            <b>{customer.full_name}</b>
            <small>{customer.phone}</small>
            <strong>{customer.points} نقطة</strong>

<div className="customer-points-actions">
  <input
    type="number"
    min="1"
    step="1"
    placeholder="عدد النقاط"
    value={customer.pointsAmount || ''}
    onChange={(e) => {
      const value = e.target.value;
      setCustomerAccounts(prev =>
        prev.map(c =>
          c.id === customer.id
            ? { ...c, pointsAmount: value }
            : c
        )
      );
    }}
  />

  <button
    type="button"
    disabled={customerBusy || !Number.isInteger(Number(customer.pointsAmount)) || Number(customer.pointsAmount) <= 0}
    onClick={() => changeCustomerPoints(customer, Number(customer.pointsAmount))}
  >
    إضافة نقاط
  </button>

  <button
    type="button"
    disabled={customerBusy || !Number.isInteger(Number(customer.pointsAmount)) || Number(customer.pointsAmount) <= 0 || Number(customer.pointsAmount) > Number(customer.points || 0)}
    onClick={() => changeCustomerPoints(customer, -Number(customer.pointsAmount))}
  >
    خصم نقاط
  </button>
</div>
          </div>
        </div>
      ))
    )}
  </div>
)}
   
        {adminTab === 'categories' && <>
          <form className="product-form" onSubmit={saveCategories}><h3>{editingCategory ? 'تعديل القسم' : 'إضافة قسم'}</h3>
   <div className="fields"><input className="full" placeholder="اسم القسم" value={categoryDraft} onChange={e => setCategoryDraft(e.target.value)} required/></div> <select
  className="full"
  value={parentCategoryDraft}
  onChange={e => setParentCategoryDraft(e.target.value)}
>
  <option value="">قسم رئيسي جديد</option>
  {mainCategories.map(c => (
    <option key={c.id} value={c.id}>{c.name}</option>
  ))}
</select>
            <div className="form-actions"><button className="gold" disabled={busy}><Plus size={16}/> حفظ القسم</button>
              {editingCategory && <button type="button" className="outline" onClick={() => {
  setEditingCategory(null);
  setCategoryDraft('');
  setParentCategoryDraft('');
}}>إلغاء</button>}
            </div>
          </form>
          
<div className="admin-products">
  <h3>الأقسام</h3>

  {categories
    .filter(c => !c.parent_id || !categories.some(parent => parent.id === c.parent_id))
    .map(c => (
      <div key={c.id}>
        <div className="admin-product">
          <div className="grow">
            <b>{c.name}</b>
            <small>قسم رئيسي</small>
          </div>
          <button
            className="outline"
            onClick={() => {
              setEditingCategory(c.id);
              setCategoryDraft(c.name);
              setParentCategoryDraft(c.parent_id || '');
            }}
          >
            تعديل
          </button>
          <button className="icon-btn" onClick={() => removeCategory(c.id)}>
            <Trash2 size={16}/>
          </button>
        </div>

        {categories
          .filter(child => child.parent_id === c.id)
          .map(child => (
            <div className="admin-product" key={child.id} style={{marginInlineStart: '25px'}}>
              <div className="grow">
                <b>↳ {child.name}</b>
                <small>قسم فرعي تابع لـ {c.name}</small>
              </div>
              <button
                className="outline"
                onClick={() => {
                  setEditingCategory(child.id);
                  setCategoryDraft(child.name);
                  setParentCategoryDraft(child.parent_id || '');
                }}
              >
                تعديل
              </button>
              <button className="icon-btn" onClick={() => removeCategory(child.id)}>
                <Trash2 size={16}/>
              </button>
            </div>
          ))}
      </div>
    ))}
</div>
</>}


        {adminTab === 'settings' && <form className="product-form" onSubmit={saveStoreSettings}>
          <h3>إعدادات المتجر والتواصل والدفع</h3>
          <div className="fields">
            <input placeholder="اسم المتجر" value={draftSettings.store_name || ''} onChange={e => setDraftSettings({ ...draftSettings, store_name: e.target.value })}/>
            <input placeholder="رقم الهاتف" value={draftSettings.phone || ''} onChange={e => setDraftSettings({ ...draftSettings, phone: e.target.value })}/>
            <input placeholder="رقم واتساب (بالكود الدولي)" value={draftSettings.whatsapp || ''} onChange={e => setDraftSettings({ ...draftSettings, whatsapp: e.target.value })}/>
            <input placeholder="اسم حساب إنستجرام" value={draftSettings.instagram || ''} onChange={e => setDraftSettings({ ...draftSettings, instagram: e.target.value })}/>
            <input placeholder="رابط إنستجرام" value={draftSettings.instagram_url || ''} onChange={e => setDraftSettings({ ...draftSettings, instagram_url: e.target.value })}/>
            <input
  className="full"
  type="url"
  placeholder="رابط فيديو تعريف المتجر (MP4)"
  value={draftSettings.intro_video_url || ''}
  onChange={e => setDraftSettings({
    ...draftSettings,
    intro_video_url: e.target.value
  })}
/>
            <input placeholder="رقم فودافون كاش" value={draftSettings.vodafone_cash || ''} onChange={e => setDraftSettings({ ...draftSettings, vodafone_cash: e.target.value })}/>
            <input placeholder="بيانات InstaPay" value={draftSettings.instapay || ''} onChange={e => setDraftSettings({ ...draftSettings, instapay: e.target.value })}/>
            <input type="number" min="0" placeholder="مصاريف الشحن" value={draftSettings.shipping_fee || '0'} onChange={e => setDraftSettings({ ...draftSettings, shipping_fee: e.target.value })}/>
            <textarea className="full" placeholder="بيانات التحويل البنكي (اختياري)" value={draftSettings.bank_details || ''} onChange={e => setDraftSettings({ ...draftSettings, bank_details: e.target.value })}/>
            <div className="full"><b>طرق الدفع المتاحة</b><div className="check-row">
              {[
                ['cash_on_delivery', 'الدفع عند الاستلام'],
                ['vodafone_cash', 'فودافون كاش'],
                ['instapay', 'InstaPay'],
                ['bank_transfer', 'تحويل بنكي']
              ].map(([value, label]) => <label key={value}>
                <input type="checkbox" checked={draftEnabledPayments.includes(value)}
                  onChange={e => {
                    const next = e.target.checked ? [...draftEnabledPayments, value] : draftEnabledPayments.filter(x => x !== value);
                    setDraftSettings({ ...draftSettings, payment_methods: next.join(',') });
                  }}/> {label}
              </label>)}
            </div></div>
          </div>
          <div className="form-actions"><button className="gold" disabled={busy}><Save size={16}/>{busy ? 'جارٍ الحفظ...' : 'حفظ الإعدادات'}</button></div>
        </form>}
       {adminTab === 'reviews' && (
  <div className="orders">
    <h3>تقييمات العملاء ({adminReviews.length})</h3>

    {adminReviewsBusy ? (
      <p className="empty">جاري تحميل التقييمات...</p>
    ) : adminReviews.length === 0 ? (
      <p className="empty">لا توجد تقييمات حتى الآن</p>
    ) : (
      adminReviews.map(review => (
        <div className="order" key={review.review_id}>
          <div>
            <b>{review.product_name}</b>

            <small>العميل: {review.customer_name}</small>

            <strong>
              {'★'.repeat(Number(review.rating))}
              {'☆'.repeat(5 - Number(review.rating))}
            </strong>

            <p>{review.comment || 'بدون تعليق'}</p>

            <small>
              الحالة: {
                review.status === 'pending'
                  ? 'في انتظار الاعتماد'
                  : review.status === 'approved'
                    ? 'معتمد'
                    : 'مرفوض'
              }
            </small>

            {review.status === 'pending' && (
              <div className="payment-review">
                <button
                  type="button"
                  disabled={adminReviewsBusy}
                  onClick={() =>
                    moderateReview(review.review_id, 'approved')
                  }
                >
                  اعتماد التقييم
                </button>

                <button
                  type="button"
                  disabled={adminReviewsBusy}
                  onClick={() =>
                    moderateReview(review.review_id, 'rejected')
                  }
                >
                  رفض التقييم
                </button>
              </div>
            )}
          </div>
        </div>
      ))
    )}
  </div>
)} 
      </>}
    </main>}

    <footer><b>{settings.store_name || 'YAKOOT STORE'}</b><span>© 2026 · اختيارات تليق بك</span>
      {settings.phone && <span>هاتف: {settings.phone}</span>}
      {settings.instagram_url && <a href={settings.instagram_url} target="_blank" rel="noreferrer">إنستجرام</a>}
      {settings.whatsapp && <a href={`https://wa.me/${String(settings.whatsapp).replace(/\D/g, '')}`} target="_blank" rel="noreferrer">تواصل واتساب</a>}
    </footer>

    {notice && <div className="toast" onClick={() => setNotice('')}>{notice}<button>×</button></div>}

    {checkout && <div className="modal-back"><form className="checkout" onSubmit={submitOrder}>
      <button type="button" className="close" onClick={() => setCheckout(false)}>×</button>
      <h2>بيانات الطلب</h2>
<div className="total">
  <span>قيمة المنتجات</span>
  <strong>{money(total)}</strong>
</div>
<div className="total">
  <span>مصاريف الشحن</span>
  <strong>{shippingFee === null ? 'أدخل المحافظة' : money(shippingFee)}</strong>
</div>
<div className="total">
  <span>الإجمالي شامل الشحن</span>
  <strong>{money(grandTotal)}</strong>
</div>
      <div className="fields">
        <input placeholder="الاسم بالكامل" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required/>
        <input placeholder="رقم الهاتف" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required/>
        <input placeholder="رقم إضافي (اختياري)" value={form.phone2} onChange={e => setForm({ ...form, phone2: e.target.value })}/>
        <input placeholder="المحافظة" value={form.governorate} onChange={e => setForm({ ...form, governorate: e.target.value })} required/>
        <input placeholder="المدينة / المنطقة" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} required/>
        <textarea className="full" placeholder="العنوان بالتفصيل" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} required/>
        {customerProfile && availablePoints > 0 && (
  <div className="full points-redemption">
    <label>رصيد نقاطك: {availablePoints} نقطة</label>
    <input
      type="number"
      min="0"
      max={Math.min(availablePoints, Math.floor(total))}
      value={pointsToUse}
      onChange={e => setPointsToUse(
        Math.max(0, Math.min(
          Number(e.target.value) || 0,
          availablePoints,
          Math.floor(total)
        ))
      )}
      placeholder="عدد النقاط المراد استخدامها"
    />
    <small>كل نقطة تخصم جنيهًا واحدًا من قيمة المنتجات.</small>
    <p>الخصم الحالي: {money(pointsDiscount)}</p>
  </div>
)}
        <select className="full" value={form.payment_method} onChange={e => setForm({ ...form, payment_method: e.target.value })}>
          {enabledPayments.map(method => <option key={method} value={method}>
            {({ cash_on_delivery: 'الدفع عند الاستلام', vodafone_cash: 'فودافون كاش', instapay: 'InstaPay', bank_transfer: 'تحويل بنكي' })[method] || method}
          </option>)}
        </select>
        {form.payment_method === 'vodafone_cash' && settings.vodafone_cash && <p className="full">حوّل على فودافون كاش: <b>{settings.vodafone_cash}</b></p>}
        {form.payment_method === 'instapay' && settings.instapay && <p className="full">بيانات InstaPay: <b>{settings.instapay}</b></p>}
        {form.payment_method === 'bank_transfer' && settings.bank_details && <p className="full">{settings.bank_details}</p>}
        {['vodafone_cash', 'instapay'].includes(form.payment_method) && (
  <div className="full points-redemption">
    <label>صورة إيصال التحويل</label>
    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      onChange={e => setPaymentReceipt(e.target.files?.[0] || null)}
    />
    <small>ارفع صورة واضحة للإيصال، بحد أقصى 5 ميجابايت.</small>
    {paymentReceipt && (
      <p>تم اختيار: {paymentReceipt.name}</p>
    )}
  </div>
)}
        <textarea className="full" placeholder="ملاحظات (اختياري)" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}/>
      </div>
      <button className="gold wide" disabled={busy}>{busy ? 'جارٍ إرسال الطلب...' : 'تأكيد الطلب'}</button>
        </form></div>}

    <div className="bottom-nav">
  <button
    className={page === 'store' ? 'active' : ''}
    onClick={() => {
      setPage('store');
      setMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }}
  >
    <Store size={21} />
    <span>الرئيسية</span>
  </button>

  <button
    className={page === 'account' ? 'active' : ''}
    onClick={() => {
      setPage('account');
      setMenuOpen(false);
      setCustomerAccountOpen(true);
    }}
  >
    <span className="nav-user-icon">♙</span>
    <span>حسابك</span>
  </button>

  <button
    className={page === 'cart' ? 'active' : ''}
    onClick={() => {
      setPage('cart');
      setMenuOpen(false);
    }}
  >
    <ShoppingBag size={21} />
    <span>عربة التسوق</span>
    <em>{cart.reduce((s, x) => s + x.qty, 0)}</em>
  </button>

  <button
    className={menuOpen ? 'active' : ''}
    onClick={() => setMenuOpen(!menuOpen)}
  >
    <span className="nav-menu-icon">☰</span>
    <span>القائمة</span>
  </button>

  {menuOpen && (
    <div className="bottom-menu">
      <button onClick={() => { setPage('favorites'); setMenuOpen(false); }}>
        <Heart size={17} /> منتجات مهتم بيها
      </button>

      <button onClick={() => { setPage('tracking'); setMenuOpen(false); }}>
        <Package size={17} /> متابعة الطلب
      </button>

      {isAdmin && (
        <button onClick={() => { setPage('admin'); setMenuOpen(false); }}>
          <LayoutDashboard size={17} /> الإدارة
        </button>
      )}
    </div>
  )}
</div>

{showInstallHelp && (
  <div className="install-help-overlay">
    <div className="install-help-box">
      <button
        type="button"
        onClick={() => setShowInstallHelp(false)}
      >
        ✕
      </button>

      <h3>تثبيت YAKOOT STORE</h3>
      <p>
        اضغط على قائمة المتصفح ⋮ ثم اختر
        «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».
      </p>

      <button
        type="button"
        onClick={() => setShowInstallHelp(false)}
      >
        فهمت
      </button>
    </div>
  </div>
)}
  </div>;
}

registerSW({ immediate: true });
createRoot(document.getElementById('root')).render(<App />);
