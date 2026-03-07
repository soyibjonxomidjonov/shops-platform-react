'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState, useCallback, useRef } from 'react';
import { shops, products, orders } from '@/lib/api';
import { Shop, Product } from '@/types';

type CartItem = { product: Product; qty: number };
type Fly = { id: number; x: number; y: number; tx: number; ty: number };

export default function ShopPage({ params }: { params: { slug: string } }) {
  const [shop, setShop]                 = useState<Shop | null>(null);
  const [prods, setProds]               = useState<Product[]>([]);
  const [loading, setLoading]           = useState(true);
  const [notFound, setNotFound]         = useState(false);
  const [cart, setCart]                 = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen]         = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [detailProd, setDetailProd]     = useState<Product | null>(null);
  const [search, setSearch]             = useState('');
  const [searchOpen, setSearchOpen]     = useState(false);
  const [ordering, setOrdering]         = useState(false);
  const [orderOk, setOrderOk]           = useState(false);
  const [form, setForm]                 = useState({ first_name:'', phone_number:'', address:'' });
  const [isDark, setIsDark]             = useState(false);
  const [flies, setFlies]               = useState<Fly[]>([]);
  const [cartPop, setCartPop]           = useState(false);
  const cartRef                         = useRef<HTMLButtonElement>(null);
  const flyId                           = useRef(0);

  const API = (process.env.NEXT_PUBLIC_API_URL || 'https://shops-platform.uz/api/v1').replace('/api/v1','');

  // Theme — default LIGHT
  useEffect(() => {
    const saved = localStorage.getItem('shopTheme');
    const dark = saved === 'dark';
    setIsDark(dark);
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    localStorage.setItem('shopTheme', next ? 'dark' : 'light');
  };

  useEffect(() => {
    (async () => {
      try {
        const s = await shops.getBySlug(params.slug);
        if (!s) { setNotFound(true); return; }
        setShop(s);
        const p = await products.list({ shop: String(s.id) });
        setProds(p.results);
      } catch { setNotFound(true); }
      finally { setLoading(false); }
    })();
  }, [params.slug]);

  const getQty = useCallback((id: number) => cart.find(c => c.product.id === id)?.qty || 0, [cart]);

  const flyToCart = (e: React.MouseEvent) => {
    if (!cartRef.current) return;
    const r = cartRef.current.getBoundingClientRect();
    const id = ++flyId.current;
    setFlies(f => [...f, { id, x: e.clientX, y: e.clientY, tx: r.left + r.width / 2 - e.clientX, ty: r.top + r.height / 2 - e.clientY }]);
    setTimeout(() => {
      setFlies(f => f.filter(i => i.id !== id));
      setCartPop(true);
      setTimeout(() => setCartPop(false), 400);
    }, 620);
  };

  const addItem = (prod: Product, e?: React.MouseEvent) => {
    const currentQty = getQty(prod.id);
    if (currentQty >= prod.stock) return; // stok limitidan oshmasin
    if (e) flyToCart(e);
    setCart(c => {
      const ex = c.find(i => i.product.id === prod.id);
      if (ex) return c.map(i => i.product.id === prod.id ? { ...i, qty: i.qty + 1 } : i);
      return [...c, { product: prod, qty: 1 }];
    });
  };
  const subItem = (id: number) => setCart(c => {
    const ex = c.find(i => i.product.id === id);
    if (!ex || ex.qty <= 1) return c.filter(i => i.product.id !== id);
    return c.map(i => i.product.id === id ? { ...i, qty: i.qty - 1 } : i);
  });

  const total = cart.reduce((s, i) => s + Number(i.product.price) * i.qty, 0);
  const count = cart.reduce((s, i) => s + i.qty, 0);

  const placeOrder = async () => {
    if (!shop) return;
    setOrdering(true);
    try {
      await orders.create({
        ...form, shop: shop.id,
        items_json: cart.map(i => ({ product_id: i.product.id, product_name: i.product.name, price: i.product.price,
            quantity: i.qty, item_total: Number(i.product.price) * i.qty, unity: i.product.unity })),
        total_price: Math.round(total), status: 'yangi',
      });
      setOrderOk(true); setCart([]); setCheckoutOpen(false);
    } finally { setOrdering(false); }
  };


  const imgUrl = (s: string) => (!s || s.startsWith('http') || s.startsWith('data:')) ? s : API + s;
  const filtered = prods.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
  const formOk = form.first_name.trim() && form.phone_number.trim() && form.address.trim();

  // ── Color tokens ──
  const T = {
    bg:      isDark ? '#0f1014' : '#f6f7f9',
    card:    isDark ? '#1a1d25' : '#ffffff',
    card2:   isDark ? '#22252f' : '#f0f2f6',
    border:  isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)',
    text:    isDark ? '#eef0f8' : '#0d0f14',
    text2:   isDark ? '#7a829a' : '#5a6278',
    text3:   isDark ? '#3d4260' : '#a8b0c4',
    glass:   isDark ? 'rgba(15,16,20,0.93)' : 'rgba(255,255,255,0.95)',
    green:   '#22c55e',
    greenD:  '#16a34a',
    red:     '#ef4444',
    shadow:  isDark ? '0 2px 20px rgba(0,0,0,.45)' : '0 2px 20px rgba(0,0,0,.07)',
  };

  if (loading) return (
    <div style={{ minHeight:'100vh', background: T.bg, display:'flex', alignItems:'center', justifyContent:'center' }}>
      <style suppressHydrationWarning>{`@keyframes _sp{to{transform:rotate(360deg)}}`}</style>
      <div style={{ width:38, height:38, borderRadius:'50%', border:`3px solid ${T.border}`, borderTopColor: T.green, animation:'_sp .75s linear infinite' }}/>
    </div>
  );

  if (notFound) return (
    <div style={{ minHeight:'100vh', background: T.bg, display:'flex', alignItems:'center', justifyContent:'center', textAlign:'center', padding:32, fontFamily:'system-ui' }}>
      <div><div style={{ fontSize:72 }}>🏪</div><h2 style={{ color: T.text, marginTop:16, fontWeight:800 }}>Do'kon topilmadi</h2></div>
    </div>
  );

  return (
    <div style={{ minHeight:'100vh', background: T.bg, color: T.text, fontFamily:"'Plus Jakarta Sans',-apple-system,sans-serif" }}>
      <style suppressHydrationWarning>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}

        /* ── Core animations ── */
        @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        @keyframes fadeIn{from{opacity:0}to{opacity:1}}
        @keyframes slideUp{from{transform:translateY(100%)}to{transform:translateY(0)}}
        @keyframes slideIn{from{transform:translateX(100%)}to{transform:translateX(0)}}
        @keyframes _sp{to{transform:rotate(360deg)}}
        @keyframes pop{0%{transform:scale(1)}40%{transform:scale(1.38)}75%{transform:scale(.9)}100%{transform:scale(1)}}
        @keyframes blink{0%,100%{opacity:1}55%{opacity:.25}}
        @keyframes flyDot{to{transform:translate(var(--tx),var(--ty)) scale(0.1);opacity:0}}

        /* ── Wow animations ── */
        @keyframes shimmer{0%{background-position:-400px 0}100%{background-position:400px 0}}
        @keyframes floatY{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
        @keyframes scaleIn{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:scale(1)}}
        @keyframes glow{0%,100%{box-shadow:0 0 20px rgba(34,197,94,.3)}50%{box-shadow:0 0 40px rgba(34,197,94,.6),0 0 80px rgba(34,197,94,.2)}}
        @keyframes gradientShift{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
        @keyframes badgePop{0%{transform:scale(0) rotate(-10deg)}70%{transform:scale(1.15) rotate(3deg)}100%{transform:scale(1) rotate(0deg)}}
        @keyframes slideRight{from{transform:translateX(-16px);opacity:0}to{transform:translateX(0);opacity:1}}
        @keyframes ripple{0%{transform:scale(0);opacity:.6}100%{transform:scale(2.5);opacity:0}}
        @keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}

        /* ── Card ── */
        .pcard{
          transition:transform .3s cubic-bezier(.34,1.56,.64,1), box-shadow .3s;
          cursor:pointer;
          position:relative;
        }
        .pcard::before{
          content:'';
          position:absolute;
          inset:0;
          border-radius:20px;
          background:linear-gradient(135deg,rgba(34,197,94,.08),transparent);
          opacity:0;
          transition:opacity .3s;
          pointer-events:none;
          z-index:0;
        }
        .pcard:hover{transform:translateY(-10px) scale(1.02);}
        .pcard:hover::before{opacity:1;}
        .pcard:hover .pimg{transform:scale(1.09);}
        .pcard:hover .card-shine{opacity:1!important;}
        .pcard:active{transform:translateY(-4px) scale(.99);}
        .pimg{transition:transform .5s cubic-bezier(.22,1,.36,1);}

        /* ── Add button with ripple ── */
        .btn{border:none;cursor:pointer;font-family:inherit;font-weight:700;transition:all .2s cubic-bezier(.34,1.56,.64,1);position:relative;overflow:hidden;}
        .btn::after{content:'';position:absolute;inset:50% 50%;background:rgba(255,255,255,.25);border-radius:50%;transform:scale(0);transition:none;pointer-events:none;}
        .btn:active::after{inset:-50%;transform:scale(1);transition:transform .4s,opacity .4s;opacity:0;}
        .btn:hover:not(:disabled){transform:translateY(-2px);filter:brightness(1.08);}
        .btn:active:not(:disabled){transform:scale(.97);}

        /* ── Qty buttons ── */
        .ibtn{border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .18s cubic-bezier(.34,1.56,.64,1);}
        .ibtn:active{transform:scale(.88);}
        .qbtn{border:none;cursor:pointer;font-weight:900;font-family:inherit;transition:all .15s cubic-bezier(.34,1.56,.64,1);display:flex;align-items:center;justify-content:center;}
        .qbtn:hover:not(:disabled){background:rgba(34,197,94,.15)!important;}
        .qbtn:active:not(:disabled){transform:scale(.8);}

        /* ── Input ── */
        .inp{font-family:inherit;outline:none;transition:border-color .18s,box-shadow .18s,transform .15s;}
        .inp:focus{border-color:#22c55e!important;box-shadow:0 0 0 3px rgba(34,197,94,.14)!important;transform:scale(1.01);}

        /* ── Cart item ── */
        .cart-item{transition:all .2s;animation:slideRight .25s ease both;}
        .cart-item:hover{transform:translateX(3px);}

        /* ── Price shimmer ── */
        .price-shimmer{
          background:linear-gradient(90deg,#22c55e 0%,#86efac 40%,#22c55e 60%,#16a34a 100%);
          background-size:400px 100%;
          -webkit-background-clip:text;
          -webkit-text-fill-color:transparent;
          background-clip:text;
          animation:shimmer 3s linear infinite;
        }

        /* ── Scrollbar ── */
        ::-webkit-scrollbar{width:3px}
        ::-webkit-scrollbar-thumb{background:rgba(128,128,128,.15);border-radius:99px}
      `}</style>

      {/* ── fly dots ── */}
      {flies.map(f => (
        <div key={f.id} style={{
          position:'fixed', left: f.x - 14, top: f.y - 14,
          width:28, height:28, borderRadius:'50%', background: T.green,
          zIndex:9999, pointerEvents:'none',
          display:'flex', alignItems:'center', justifyContent:'center',
          boxShadow:`0 0 10px rgba(34,197,94,.7)`,
          animation:'flyDot .62s cubic-bezier(.4,0,.15,1) forwards',
          ['--tx' as any]: `${f.tx}px`, ['--ty' as any]: `${f.ty}px`,
        }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
            <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
            <path d="M1 1h4l2.68 13.39a2 2 0 001.63 1.61h9.72a2 2 0 001.63-1.61L23 6H6"/>
          </svg>
        </div>
      ))}

      {/* ════════ HEADER ════════ */}
      <header style={{
        position:'sticky', top:0, zIndex:50,
        background: T.glass, backdropFilter:'blur(24px)', WebkitBackdropFilter:'blur(24px)',
        borderBottom:`1px solid ${T.border}`,
        height:64, padding:'0 18px',
        display:'flex', alignItems:'center', justifyContent:'space-between', gap:12,
        overflow:'visible',
      }}>
        {/* Left: shop info */}
        <div style={{ display:'flex', alignItems:'center', gap:11, minWidth:0, flex:1 }}>
          <div style={{
            width:42, height:42, borderRadius:13, flexShrink:0,
            background:`linear-gradient(135deg,${T.green},${T.greenD})`,
            display:'flex', alignItems:'center', justifyContent:'center',
            fontWeight:900, fontSize:20, color:'white',
            boxShadow:`0 4px 14px rgba(34,197,94,.38)`,
          }}>
            {shop!.name[0].toUpperCase()}
          </div>
          <div style={{ minWidth:0 }}>
            <div style={{ fontWeight:800, fontSize:17, lineHeight:1.15, color: T.text, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
              {shop!.name}
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:5, marginTop:2 }}>
              <span style={{ width:6, height:6, borderRadius:'50%', background: T.green, flexShrink:0, animation:'blink 2.5s infinite' }}/>
              <span style={{ fontSize:12, color: T.text2, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                {shop!.address || 'Ochiq'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: actions */}
        <div style={{ display:'flex', gap:8, alignItems:'center', flexShrink:0 }}>
          {/* Search */}
          <button className="ibtn" onClick={() => setSearchOpen(v => !v)} style={{
            width:40, height:40, borderRadius:12,
            background: searchOpen ? 'rgba(34,197,94,.12)' : T.card2,
            color: searchOpen ? T.green : T.text2,
          }}>
            {searchOpen
              ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            }
          </button>

          {/* Theme */}
          <button className="ibtn" onClick={toggleTheme} style={{ width:40, height:40, borderRadius:12, background: T.card2, color: T.text2 }}>
            {isDark
              ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
              : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>
            }
          </button>

          {/* Cart — single button */}
          <div style={{ position:'relative', flexShrink:0 }}>
            <button ref={cartRef} className="ibtn btn" onClick={() => setCartOpen(true)} style={{
              position:'relative', height:40,
              padding: count > 0 ? '0 16px' : '0 13px',
              borderRadius:12, fontFamily:'inherit',
              background: count > 0 ? T.green : T.card2,
              color: count > 0 ? 'white' : T.text2,
              display:'flex', alignItems:'center', gap:8,
              fontSize:14, fontWeight:700,
              boxShadow: count > 0 ? `0 4px 20px rgba(34,197,94,.5), 0 0 0 0 rgba(34,197,94,.3)` : 'none',
              transition:'all .25s cubic-bezier(.34,1.56,.64,1)',
              animation: cartPop ? 'pop .4s ease' : count > 0 ? 'glow 2.5s ease-in-out infinite' : 'none',
            }}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                <path d="M1 1h4l2.68 13.39a2 2 0 001.63 1.61h9.72a2 2 0 001.63-1.61L23 6H6"/>
              </svg>
              {count > 0 && <span style={{ fontWeight:800, whiteSpace:'nowrap' }}>{total.toLocaleString()} so'm</span>}
            </button>
            {count > 0 && (
              <span style={{
                position:'absolute', top:-7, right:-7,
                background: T.red, color:'white', borderRadius:'50%',
                width:20, height:20, fontSize:11, fontWeight:900,
                display:'flex', alignItems:'center', justifyContent:'center',
                boxShadow:`0 2px 8px rgba(239,68,68,.55)`,
                pointerEvents:'none',
              }}>{count}</span>
            )}
          </div>
        </div>
      </header>

      {/* Search dropdown */}
      {searchOpen && (
        <div style={{ background: T.card, borderBottom:`1px solid ${T.border}`, padding:'12px 18px', animation:'fadeUp .18s ease' }}>
          <div style={{ position:'relative' }}>
            <svg style={{ position:'absolute', left:13, top:'50%', transform:'translateY(-50%)', pointerEvents:'none' }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={T.text3} strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input autoFocus className="inp" placeholder="Mahsulot qidirish..." value={search} onChange={e => setSearch(e.target.value)}
              style={{ width:'100%', background: T.card2, border:`1.5px solid ${T.border}`, borderRadius:12, color: T.text, paddingLeft:40, paddingRight:14, paddingTop:11, paddingBottom:11, fontSize:14 }}/>
          </div>
        </div>
      )}

      {/* ════════ HERO BANNER ════════ */}
      <div style={{
        margin:'14px 14px 0', borderRadius:22, overflow:'hidden',
        position:'relative', minHeight:160, padding:'32px 36px',
        background:'linear-gradient(125deg,#064e1f,#14532d,#166534,#15803d,#22c55e,#16a34a)',
        backgroundSize:'300% 300%',
        animation:'gradientShift 6s ease infinite',
        display:'flex', alignItems:'center',
      }}>
        {/* Decorative circles */}
        <div style={{ position:'absolute', right:-30, top:-40, width:220, height:220, borderRadius:'50%', background:'rgba(255,255,255,.06)', animation:'floatY 4s ease-in-out infinite' }}/>
        <div style={{ position:'absolute', right:130, bottom:-60, width:160, height:160, borderRadius:'50%', background:'rgba(255,255,255,.04)', animation:'floatY 5s ease-in-out infinite reverse' }}/>
        <div style={{ position:'absolute', left:'40%', top:-20, width:100, height:100, borderRadius:'50%', background:'rgba(134,239,172,.08)' }}/>
        {/* Noise overlay for texture */}
        <div style={{ position:'absolute', inset:0, backgroundImage:'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\' opacity=\'0.03\'/%3E%3C/svg%3E")', opacity:.4 }}/>
        <div style={{ position:'relative', zIndex:1 }}>
          <div style={{ display:'inline-flex', alignItems:'center', gap:7, background:'rgba(0,0,0,.22)', borderRadius:99, padding:'5px 14px', marginBottom:14, animation:'scaleIn .5s ease .1s both' }}>
            <span style={{ width:7, height:7, borderRadius:'50%', background:'#86efac', animation:'blink 2.5s infinite' }}/>
            <span style={{ fontSize:11, fontWeight:700, color:'rgba(255,255,255,.9)', textTransform:'uppercase' as const, letterSpacing:'.08em' }}>
              Ochiq · {prods.length} mahsulot
            </span>
          </div>
          <h1 style={{ fontWeight:900, fontSize:'clamp(22px,4vw,34px)', color:'white', lineHeight:1.15, maxWidth:420, letterSpacing:'-.03em', animation:'fadeUp .5s ease .15s both', textShadow:'0 2px 20px rgba(0,0,0,.2)' }}>
            {shop!.description || `${shop!.name} do'koniga xush kelibsiz!`}
          </h1>
          {shop!.address && (
            <div style={{ display:'flex', alignItems:'center', gap:5, marginTop:12, animation:'fadeUp .5s ease .25s both' }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.6)" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
              <span style={{ fontSize:13, color:'rgba(255,255,255,.7)', fontWeight:500 }}>{shop!.address}</span>
            </div>
          )}
        </div>
      </div>

      {/* ════════ PRODUCT GRID ════════ */}
      <main style={{ padding:'16px 14px' }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign:'center', paddingTop:72, color: T.text3 }}>
            <div style={{ fontSize:56, marginBottom:14 }}>📦</div>
            <p style={{ fontSize:16, fontWeight:600 }}>Mahsulot topilmadi</p>
          </div>
        ) : (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))', gap:16 }}>
            {filtered.map((prod, idx) => {
              const q = getQty(prod.id);
              const sold = prod.stock === 0;
              const low = prod.stock > 0 && prod.stock <= 5;
              return (
                <div key={prod.id} className="pcard"
                  style={{ background: T.card, border:`1px solid ${T.border}`, borderRadius:20, overflow:'hidden', display:'flex', flexDirection:'column', boxShadow: T.shadow, animation:`fadeUp .45s cubic-bezier(.22,1,.36,1) ${idx * .06}s both` }}>

                  {/* Shine overlay */}
                  <div className="card-shine" style={{ position:'absolute', inset:0, borderRadius:20, background:'linear-gradient(135deg,rgba(255,255,255,.12) 0%,transparent 50%)', opacity:0, transition:'opacity .3s', pointerEvents:'none', zIndex:2 }}/>

                  {/* Image */}
                  <div onClick={() => setDetailProd(prod)}
                    style={{ height:220, background: T.card2, position:'relative', overflow:'hidden', flexShrink:0 }}>
                    {prod.image
                      ? <img src={imgUrl(prod.image)} alt={prod.name} className="pimg" style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
                      : <div style={{ width:'100%', height:'100%', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:12 }}>
                          <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke={isDark?'#2a2e40':'#d1d5db'} strokeWidth="1"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/></svg>
                          <span style={{ fontSize:13, color: T.text3, fontWeight:500 }}>Rasm yo'q</span>
                        </div>
                    }
                    {sold && (
                      <div style={{ position:'absolute', inset:0, background:'rgba(0,0,0,.6)', backdropFilter:'blur(3px)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                        <span style={{ background: T.red, color:'white', padding:'7px 20px', borderRadius:99, fontSize:13, fontWeight:800, letterSpacing:'.05em', animation:'badgePop .4s cubic-bezier(.34,1.56,.64,1)' }}>TUGAGAN</span>
                      </div>
                    )}
                    {low && !sold && (
                      <span style={{ position:'absolute', top:10, left:10, background:'rgba(234,88,12,.92)', color:'white', padding:'5px 13px', borderRadius:99, fontSize:12, fontWeight:700, animation:'badgePop .4s cubic-bezier(.34,1.56,.64,1)' }}>⚡ {prod.stock} ta qoldi</span>
                    )}
                    {/* View hint */}
                    <div style={{ position:'absolute', inset:0, background:'linear-gradient(to top,rgba(0,0,0,.28) 0%,transparent 45%)', opacity:0, transition:'opacity .3s', display:'flex', alignItems:'flex-end', justifyContent:'center', paddingBottom:12 }}
                      onMouseEnter={e => (e.currentTarget.style.opacity='1')}
                      onMouseLeave={e => (e.currentTarget.style.opacity='0')}>
                      <span style={{ color:'white', fontSize:12, fontWeight:700, letterSpacing:'.06em', textTransform:'uppercase' as const }}>Ko'proq →</span>
                    </div>
                  </div>

                  {/* Info */}
                  <div style={{ padding:'16px 16px 18px', flex:1, display:'flex', flexDirection:'column', gap:5, position:'relative', zIndex:1 }}>
                    <div style={{ fontWeight:800, fontSize:16, lineHeight:1.3, color: T.text, letterSpacing:'-.015em' }}>{prod.name}</div>
                    {prod.description && (
                      <div style={{ fontSize:13, color: T.text2, lineHeight:1.55, overflow:'hidden', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical' as any }}>{prod.description}</div>
                    )}

                    {/* Price row */}
                    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginTop:8 }}>
                      <div>
                        <div style={{ display:'flex', alignItems:'baseline', gap:4 }}>
                          <span className="price-shimmer" style={{ fontWeight:900, fontSize:22, letterSpacing:'-.02em' }}>{Number(prod.price).toLocaleString()}</span>
                          <span style={{ fontSize:12, color: T.text3, fontWeight:500 }}>UZS</span>
                        </div>
                        <div style={{ fontSize:12, color: T.text3, marginTop:1 }}>1 {prod.unity} uchun</div>
                      </div>
                      <div style={{ textAlign:'right' }}>
                        <div style={{ fontSize:12, color: sold ? T.red : low ? '#f97316' : T.text3, fontWeight:(sold||low) ? 700 : 400 }}>
                          {sold ? '❌ Tugagan' : low ? `⚡ ${prod.stock} ta` : `${prod.stock} ${prod.unity}`}
                        </div>
                        <div style={{ fontSize:11, color: T.text3 }}>mavjud</div>
                      </div>
                    </div>

                    {/* Cart control */}
                    <div style={{ marginTop:12 }}>
                      {q > 0 ? (
                        <div style={{ display:'flex', alignItems:'center', border:`2px solid ${T.green}`, borderRadius:14, overflow:'hidden', background:`rgba(34,197,94,${isDark?.07:.04})`, animation:'scaleIn .2s ease' }}>
                          <button className="qbtn" onClick={() => subItem(prod.id)} style={{ flex:1, padding:'10px', background:'transparent', color: T.green, fontSize:22 }}>−</button>
                          <span style={{ fontWeight:900, fontSize:17, minWidth:36, textAlign:'center', color: T.green }}>{q}</span>
                          <button className="qbtn" onClick={e => addItem(prod, e)} disabled={q >= prod.stock}
                            style={{ flex:1, padding:'10px', background:'transparent', color: q >= prod.stock ? T.text3 : T.green, fontSize:22, opacity: q >= prod.stock ? .4 : 1 }}>+</button>
                        </div>
                      ) : (
                        <button className="btn" disabled={sold} onClick={e => !sold && addItem(prod, e)}
                          style={{ width:'100%', background: sold ? T.card2 : `linear-gradient(135deg,${T.green},${T.greenD})`, color: sold ? T.text3 : 'white', borderRadius:14, padding:'13px 0', fontSize:15, fontWeight:700, opacity: sold ? .5 : 1, cursor: sold ? 'not-allowed' : 'pointer', boxShadow: sold ? 'none' : `0 6px 20px rgba(34,197,94,.4)`, letterSpacing:'-.01em' }}>
                          {sold ? 'Tugagan' : '🛒  Savatchaga'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>



      {/* ════════ PRODUCT DETAIL ════════ */}
      {detailProd && (
        <div onClick={e => e.target === e.currentTarget && setDetailProd(null)} style={{ position:'fixed', inset:0, zIndex:200, background:'rgba(0,0,0,.7)', backdropFilter:'blur(8px)', display:'flex', alignItems:'flex-end', justifyContent:'center', animation:'fadeIn .2s ease' }}>
          <div onClick={e => e.stopPropagation()} style={{ background: T.card, borderRadius:'24px 24px 0 0', width:'100%', maxWidth:540, maxHeight:'90vh', overflowY:'auto', animation:'slideUp .3s cubic-bezier(.22,1,.36,1)' }}>
            {detailProd.image && (
              <div style={{ height:265, position:'relative', overflow:'hidden' }}>
                <img src={imgUrl(detailProd.image)} alt={detailProd.name} style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
                <div style={{ position:'absolute', inset:0, background:'linear-gradient(to top,rgba(0,0,0,.45),transparent 55%)' }}/>
              </div>
            )}
            <div style={{ padding:26 }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:14, marginBottom:14 }}>
                <h2 style={{ fontWeight:800, fontSize:23, color: T.text, lineHeight:1.2, letterSpacing:'-.02em' }}>{detailProd.name}</h2>
                <button className="ibtn" onClick={() => setDetailProd(null)} style={{ background: T.card2, borderRadius:11, width:35, height:35, color: T.text2, flexShrink:0 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
              {detailProd.description && <p style={{ color: T.text2, fontSize:14, lineHeight:1.75, marginBottom:20 }}>{detailProd.description}</p>}
              <div style={{ background: T.card2, borderRadius:16, padding:'16px 20px', marginBottom:22, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                <div>
                  <div style={{ fontSize:11, color: T.text3, fontWeight:600, textTransform:'uppercase' as const, letterSpacing:'.06em', marginBottom:4 }}>Narx</div>
                  <div style={{ fontWeight:900, fontSize:28, color: T.green, letterSpacing:'-.03em' }}>{detailProd.price.toLocaleString()} <span style={{ fontSize:15, fontWeight:600, color: T.text3 }}>UZS</span></div>
                  <div style={{ fontSize:13, color: T.text3, marginTop:2 }}>1 {detailProd.unity} uchun</div>
                </div>
                <div style={{ textAlign:'right' }}>
                  <div style={{ fontSize:11, color: T.text3, fontWeight:600, textTransform:'uppercase' as const, letterSpacing:'.06em', marginBottom:4 }}>Mavjud</div>
                  <div style={{ fontSize:18, fontWeight:700, color: detailProd.stock > 0 ? T.green : T.red }}>{detailProd.stock > 0 ? `${detailProd.stock} ta` : 'Tugagan'}</div>
                </div>
              </div>
              {getQty(detailProd.id) > 0 ? (
                <div style={{ display:'flex', alignItems:'center', border:`2px solid ${T.green}`, borderRadius:15, overflow:'hidden', background:`rgba(34,197,94,${isDark?.07:.04})` }}>
                  <button className="qbtn" onClick={() => subItem(detailProd.id)} style={{ flex:1, padding:'14px', background:'transparent', color: T.green, fontSize:24 }}>−</button>
                  <span style={{ fontWeight:900, fontSize:20, minWidth:44, textAlign:'center', color: T.green }}>{getQty(detailProd.id)}</span>
                  <button className="qbtn" onClick={e => addItem(detailProd, e)} disabled={getQty(detailProd.id) >= detailProd.stock}
                    style={{ flex:1, padding:'14px', background:'transparent', color: getQty(detailProd.id) >= detailProd.stock ? T.text3 : T.green, fontSize:24, opacity: getQty(detailProd.id) >= detailProd.stock ? .4 : 1 }}>+</button>
                </div>
              ) : (
                <button className="btn" disabled={detailProd.stock === 0}
                  onClick={e => { if (detailProd.stock > 0) { addItem(detailProd, e); setDetailProd(null); }}}
                  style={{ width:'100%', background: detailProd.stock === 0 ? T.card2 : `linear-gradient(135deg,${T.green},${T.greenD})`, borderRadius:15, padding:'16px', color: detailProd.stock === 0 ? T.text3 : 'white', fontSize:16, fontWeight:700, opacity: detailProd.stock === 0 ? .5 : 1, cursor: detailProd.stock === 0 ? 'not-allowed' : 'pointer', boxShadow: detailProd.stock === 0 ? 'none' : `0 6px 24px rgba(34,197,94,.42)` }}>
                  {detailProd.stock === 0 ? 'Tugagan' : "Savatchaga qo'shish"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ════════ CART DRAWER ════════ */}
      {cartOpen && (
        <div style={{ position:'fixed', inset:0, zIndex:100, display:'flex', justifyContent:'flex-end' }}>
          <div style={{ flex:1, background:'rgba(0,0,0,.5)', backdropFilter:'blur(4px)' }} onClick={() => setCartOpen(false)}/>
          <div style={{ width:420, maxWidth:'96vw', background: T.card, display:'flex', flexDirection:'column', animation:'slideIn .28s cubic-bezier(.22,1,.36,1)', boxShadow:'-8px 0 48px rgba(0,0,0,.25)' }}>
            <div style={{ padding:'20px 20px 16px', borderBottom:`1px solid ${T.border}`, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <div>
                <div style={{ fontWeight:800, fontSize:19, color: T.text, letterSpacing:'-.01em' }}>Savatcha</div>
                <div style={{ fontSize:13, color: T.text3, marginTop:3 }}>{count} ta mahsulot</div>
              </div>
              <button className="ibtn" onClick={() => setCartOpen(false)} style={{ background: T.card2, borderRadius:11, width:35, height:35, color: T.text2 }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <div style={{ flex:1, overflowY:'auto', padding:'12px 15px' }}>
              {cart.length === 0 ? (
                <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', paddingTop:80, gap:14, color: T.text3, textAlign:'center' }}>
                  <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth=".9" style={{ opacity:.13 }}><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 001.63 1.61h9.72a2 2 0 001.63-1.61L23 6H6"/></svg>
                  <div><div style={{ fontSize:16, fontWeight:700, color: T.text2, marginBottom:5 }}>Savatcha bo'sh</div><div style={{ fontSize:13 }}>Mahsulot qo'shing</div></div>
                </div>
              ) : cart.map(item => (
                <div key={item.product.id} style={{ background: T.card2, border:`1px solid ${T.border}`, borderRadius:14, display:'flex', alignItems:'center', overflow:'hidden', marginBottom:9, animation:'fadeUp .2s ease' }}>
                  <div style={{ width:68, height:68, background: isDark ? '#12141c' : '#eef0f4', flexShrink:0, overflow:'hidden' }}>
                    {item.product.image
                      ? <img src={imgUrl(item.product.image)} alt={item.product.name} style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
                      : <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center', opacity:.25, fontSize:22 }}>📦</div>
                    }
                  </div>
                  <div style={{ flex:1, padding:'9px 11px', minWidth:0 }}>
                    <div style={{ fontSize:14, fontWeight:700, color: T.text, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{item.product.name}</div>
                    <div style={{ fontSize:13, color: T.green, fontWeight:700, marginTop:3 }}>{item.product.price.toLocaleString()} so'm</div>
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:5, padding:'0 9px', flexShrink:0 }}>
                    <button className="qbtn" onClick={() => subItem(item.product.id)} style={{ width:30, height:30, borderRadius:9, background: isDark ? '#2a2d3a' : '#e8eaee', color: T.text, fontSize:18 }}>−</button>
                    <span style={{ fontWeight:800, fontSize:15, minWidth:22, textAlign:'center', color: T.text }}>{item.qty}</span>
                    <button className="qbtn" onClick={e => addItem(item.product, e)} style={{ width:30, height:30, borderRadius:9, background: T.green, color:'white', fontSize:18 }}>+</button>
                  </div>
                  <div style={{ padding:'0 14px 0 6px', textAlign:'right', flexShrink:0 }}>
                    <div style={{ fontSize:14, fontWeight:800, color: T.text }}>{(item.product.price * item.qty).toLocaleString()}</div>
                    <div style={{ fontSize:10, color: T.text3, marginTop:1 }}>so'm</div>
                  </div>
                </div>
              ))}
            </div>

            {cart.length > 0 && (
              <div style={{ padding:'16px 18px 22px', borderTop:`1px solid ${T.border}` }}>
                <div style={{ background: T.card2, borderRadius:14, padding:'14px 18px', marginBottom:13, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <span style={{ color: T.text2, fontSize:14, fontWeight:500 }}>Jami:</span>
                  <span style={{ fontWeight:900, fontSize:24, color: T.green, letterSpacing:'-.025em' }}>{total.toLocaleString()} <span style={{ fontSize:14, fontWeight:600, color: T.text3 }}>so'm</span></span>
                </div>
                <button className="btn" onClick={() => { setCartOpen(false); setForm({ first_name:'', phone_number:'', address:'' }); setCheckoutOpen(true); }}
                  style={{ width:'100%', background:`linear-gradient(135deg,${T.green},${T.greenD})`, borderRadius:14, padding:'15px', color:'white', fontSize:15, fontWeight:700, boxShadow:`0 6px 24px rgba(34,197,94,.38)` }}>
                  Buyurtma berish →
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ════════ CHECKOUT ════════ */}
      {checkoutOpen && (
        <div onClick={e => e.target === e.currentTarget && setCheckoutOpen(false)} style={{ position:'fixed', inset:0, zIndex:200, background:'rgba(0,0,0,.75)', backdropFilter:'blur(8px)', display:'flex', alignItems:'flex-end', justifyContent:'center', animation:'fadeIn .2s ease' }}>
          <div onClick={e => e.stopPropagation()} style={{ background: T.card, borderRadius:'24px 24px 0 0', width:'100%', maxWidth:540, maxHeight:'94vh', overflowY:'auto', padding:'28px 22px', animation:'slideUp .3s cubic-bezier(.22,1,.36,1)' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:24 }}>
              <div>
                <div style={{ fontWeight:800, fontSize:22, color: T.text, letterSpacing:'-.02em' }}>Buyurtma berish</div>
                <div style={{ fontSize:13, color: T.text3, marginTop:4 }}>{count} ta · {total.toLocaleString()} so'm</div>
              </div>
              <button className="ibtn" onClick={() => setCheckoutOpen(false)} style={{ background: T.card2, borderRadius:11, width:35, height:35, color: T.text2 }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:13 }}>
              {([
                { k:'first_name',   l:'Ismingiz',                p:"To'liq ismingiz",      ic:'👤' },
                { k:'phone_number', l:'Telefon raqam',           p:'+998 90 123 45 67',    ic:'📞' },
                { k:'address',      l:'Yetkazib berish manzili', p:"Ko'cha, uy raqami...", ic:'📍' },
              ] as const).map(f => (
                <div key={f.k}>
                  <label style={{ display:'block', fontSize:12, fontWeight:700, color: T.text2, marginBottom:7, letterSpacing:'.03em' }}>{f.l}</label>
                  <div style={{ position:'relative' }}>
                    <span style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', fontSize:16, pointerEvents:'none' }}>{f.ic}</span>
                    <input className="inp" placeholder={f.p} value={form[f.k]} onChange={e => setForm(p => ({ ...p, [f.k]: e.target.value }))}
                      style={{ width:'100%', background: T.card2, border:`1.5px solid ${T.border}`, borderRadius:13, color: T.text, paddingLeft:44, paddingRight:16, paddingTop:13, paddingBottom:13, fontSize:15 }}/>
                  </div>
                </div>
              ))}

              <div style={{ background: T.card2, border:`1px solid ${T.border}`, borderRadius:16, overflow:'hidden' }}>
                <div style={{ padding:'12px 16px', borderBottom:`1px solid ${T.border}`, fontSize:11, fontWeight:800, color: T.text2, textTransform:'uppercase' as const, letterSpacing:'.08em' }}>Buyurtma tarkibi</div>
                <div style={{ padding:'8px 16px' }}>
                  {cart.map(item => (
                    <div key={item.product.id} style={{ display:'flex', alignItems:'center', gap:11, padding:'9px 0', borderBottom:`1px solid ${T.border}` }}>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontSize:14, fontWeight:700, color: T.text, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{item.product.name}</div>
                        <div style={{ fontSize:12, color: T.text3, marginTop:2 }}>{item.product.price.toLocaleString()} / {item.product.unity}</div>
                      </div>
                      <div style={{ display:'flex', alignItems:'center', gap:5, flexShrink:0 }}>
                        <button className="qbtn" onClick={() => subItem(item.product.id)} style={{ width:27, height:27, borderRadius:8, background: isDark ? '#2a2d3a' : '#e8eaee', color: T.text, fontSize:16 }}>−</button>
                        <span style={{ fontWeight:800, fontSize:14, minWidth:22, textAlign:'center', color: T.text }}>{item.qty}</span>
                        <button className="qbtn" onClick={() => addItem(item.product)} style={{ width:27, height:27, borderRadius:8, background: T.green, color:'white', fontSize:16 }}>+</button>
                      </div>
                      <div style={{ fontSize:14, fontWeight:800, color: T.green, minWidth:78, textAlign:'right', flexShrink:0 }}>{(item.product.price * item.qty).toLocaleString()}</div>
                    </div>
                  ))}
                  <div style={{ display:'flex', justifyContent:'space-between', padding:'12px 0 4px', alignItems:'center' }}>
                    <span style={{ fontSize:15, fontWeight:700, color: T.text2 }}>Jami:</span>
                    <span style={{ fontWeight:900, fontSize:22, color: T.green, letterSpacing:'-.025em' }}>{total.toLocaleString()} <span style={{ fontSize:13, fontWeight:600, color: T.text3 }}>so'm</span></span>
                  </div>
                </div>
              </div>

              <button className="btn" onClick={placeOrder} disabled={ordering || !formOk}
                style={{ width:'100%', background: !formOk ? T.card2 : `linear-gradient(135deg,${T.green},${T.greenD})`, borderRadius:16, padding:'17px', color: !formOk ? T.text3 : 'white', fontSize:16, fontWeight:700, cursor: !formOk ? 'not-allowed' : 'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:10, marginTop:6, boxShadow: formOk ? `0 6px 24px rgba(34,197,94,.38)` : 'none', opacity: ordering ? .75 : 1 }}>
                {ordering
                  ? <><div style={{ width:20, height:20, borderRadius:'50%', border:'2.5px solid rgba(255,255,255,.3)', borderTopColor:'white', animation:'_sp .7s linear infinite' }}/>Yuborilmoqda...</>
                  : '✓  Buyurtmani tasdiqlash'
                }
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════ SUCCESS ════════ */}
      {orderOk && (
        <div style={{ position:'fixed', inset:0, zIndex:300, background:'rgba(0,0,0,.88)', backdropFilter:'blur(12px)', display:'flex', alignItems:'center', justifyContent:'center', padding:24, animation:'fadeIn .2s ease' }}>
          <div style={{ background: T.card, border:`1px solid rgba(34,197,94,.18)`, borderRadius:28, padding:'54px 40px', textAlign:'center', maxWidth:380, width:'100%', animation:'slideUp .35s cubic-bezier(.22,1,.36,1)', boxShadow:`0 24px 80px rgba(0,0,0,.4)` }}>
            <div style={{ width:82, height:82, borderRadius:'50%', background:'rgba(34,197,94,.1)', border:'2px solid rgba(34,197,94,.22)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 26px', boxShadow:`0 0 40px rgba(34,197,94,.2)` }}>
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke={T.green} strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <div style={{ fontWeight:900, fontSize:24, color: T.text, marginBottom:12, letterSpacing:'-.025em' }}>Buyurtma qabul qilindi!</div>
            <p style={{ color: T.text2, fontSize:15, lineHeight:1.75, marginBottom:32 }}>Rahmat! Tez orada siz bilan bog'lanamiz va buyurtmangizni yetkazib beramiz. 🚀</p>
            <button className="btn" onClick={() => setOrderOk(false)}
              style={{ width:'100%', background:`linear-gradient(135deg,${T.green},${T.greenD})`, borderRadius:16, padding:'15px', color:'white', fontWeight:700, fontSize:16, boxShadow:`0 6px 24px rgba(34,197,94,.4)` }}>
              Davom etish
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
