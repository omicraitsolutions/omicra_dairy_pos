import { useEffect, useMemo, useState } from 'react'
import { sb, QUICK, price, fmtQ, quickLabel, inr } from './lib'
import Admin from './Admin'
import InstallButton from './pwa/InstallButton'
import { OmicraLogo, PoweredByOmicra } from './brand/Omicra'

const CATS = ['Dairy', 'Sweets', 'Drinks']

export default function App() {
  const [s, setS] = useState(undefined)
  const [view, setView] = useState('pos')
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setS(data.session))
    const { data } = sb.auth.onAuthStateChange((_, x) => setS(x))
    return () => data.subscription.unsubscribe()
  }, [])
  if (s === undefined) return null
  if (!s) return <Login />
  return view === 'admin' ? <Admin onBack={() => setView('pos')} /> : <Pos onAdmin={() => setView('admin')} />
}

function Login() {
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [err, setErr] = useState('')
  const go = async () => { const { error } = await sb.auth.signInWithPassword({ email, password: pw }); if (error) setErr(error.message) }
  return (
    <div className="min-h-dvh grid place-items-center bg-violet-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl p-6 space-y-3">
        <h1 className="text-2xl"><OmicraLogo size={34} textClassName="text-violet-900" /></h1>
        <input className="w-full border border-violet-200 rounded-xl p-3" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
        <input className="w-full border border-violet-200 rounded-xl p-3" type="password" placeholder="Password" value={pw} onChange={e => setPw(e.target.value)} />
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button onClick={go} className="w-full bg-violet-600 text-white rounded-lg p-2.5 text-sm font-semibold">Sign in</button>
        <div className="pt-2 text-center text-violet-700"><PoweredByOmicra /></div>
      </div>
    </div>
  )
}

const Thumb = ({ p, cls }) => p.image_url
  ? <img src={p.image_url} alt="" className={`${cls} object-cover`} />
  : <div className={`${cls} grid place-items-center bg-violet-50 text-violet-300 font-semibold text-lg`}>{p.name[0]}</div>

function Pos({ onAdmin }) {
  const [products, setProducts] = useState([])
  const [cat, setCat] = useState('Dairy')
  const [cart, setCart] = useState([])
  const [sheet, setSheet] = useState(null)
  const [payOpen, setPayOpen] = useState(false)

  useEffect(() => { sb.from('products').select('*').eq('active', true).order('name').then(({ data }) => setProducts(data || [])) }, [])
  const total = useMemo(() => cart.reduce((t, l) => t + price(l.p, l.qty), 0), [cart])
  const inCart = id => cart.find(l => l.p.id === id)?.qty

  const addQty = (p, q, replace) => setCart(c => {
    const i = c.findIndex(l => l.p.id === p.id)
    if (q <= 0) return c.filter(l => l.p.id !== p.id)
    if (i < 0) return [...c, { p, qty: q }]
    return c.map((l, j) => j === i ? { ...l, qty: replace ? q : l.qty + q } : l)
  })
  const tap = p => p.category === 'Drinks' ? addQty(p, 1) : setSheet({ p, acc: [], replace: false })

  // Saves the whole bill in one database call (create_bill): either every line is
  // saved or nothing is, and prices are taken from the products table.
  const pay = async method => {
    const snap = cart
    setCart([]); setPayOpen(false)
    const { error } = await sb.rpc('create_bill', {
      p_payment_method: method,
      p_items: snap.map(l => ({ product_id: l.p.id, qty: l.qty })),
    })
    if (error) { setCart(snap); alert('Could not save bill: ' + error.message) }
  }

  return (
    <div className="h-dvh flex flex-col bg-white text-neutral-900 select-none">
      <header className="h-14 shrink-0 bg-white text-neutral-900 border-b border-violet-100 flex items-center justify-between px-4">
        <OmicraLogo size={26} textClassName="text-lg text-violet-900" />
        <div className="flex items-center gap-2">
        <InstallButton className="h-9 px-3 flex items-center gap-1.5 rounded-full bg-violet-600 text-white text-xs font-semibold active:bg-violet-700" label="Install" />
        <button aria-label="Admin" onClick={onAdmin} className="w-9 h-9 grid place-items-center rounded-full bg-violet-100 text-violet-700 active:bg-violet-200">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg>
        </button>
        </div>
      </header>

      <main className="flex-1 min-h-0 grid grid-cols-[60%_40%]">
        {/* Products 60% */}
        <section className="flex flex-col min-h-0">
          <div className="p-2 shrink-0">
            <div className="grid grid-cols-3 bg-violet-100 rounded-xl p-1">
              {CATS.map(c => (
                <button key={c} onClick={() => setCat(c)} className={`py-2 rounded-lg text-xs font-semibold ${cat === c ? 'bg-violet-600 text-white' : 'text-violet-700'}`}>{c}</button>
              ))}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-2 pb-3 grid grid-cols-2 gap-2 content-start">
            {products.filter(p => p.category === cat).map(p => {
              const q = inCart(p.id)
              return (
                <button key={p.id} onClick={() => tap(p)} className={`relative bg-white rounded-xl overflow-hidden text-left border-2 shadow-[0_2px_10px_rgba(91,33,182,0.14)] active:scale-[.97] transition-transform ${q ? 'border-violet-500' : 'border-transparent'}`}>
                  <Thumb p={p} cls="w-full aspect-[5/4]" />
                  {q > 0 && <span className="absolute top-1 right-1 bg-violet-600 text-white text-[11px] font-bold px-1.5 py-0.5 rounded-md">{fmtQ(p.base_unit, q)}</span>}
                  <div className="px-2 py-1.5">
                    <div className="text-[13px] font-semibold leading-tight truncate">{p.name}</div>
                    <div className="text-xs text-neutral-500 mt-0.5"><b className="text-neutral-900">{inr(p.base_price)}</b> / {p.base_qty !== 1 ? p.base_qty : ''}{p.base_unit}</div>
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        {/* Billing 40% */}
        <section className="flex flex-col min-h-0 bg-white border-l border-violet-100">
          <div className="px-2.5 py-2 text-xs font-semibold text-neutral-500 border-b shrink-0 flex justify-between"><span>Bill</span><span>{cart.length} item{cart.length === 1 ? '' : 's'}</span></div>
          <div className="flex-1 overflow-y-auto">
            {cart.length === 0 && <p className="p-4 text-center text-violet-300 text-xs">Tap a product to start the bill</p>}
            {cart.map(l => {
              const drink = l.p.category === 'Drinks'
              return (
                <div key={l.p.id} className="px-2.5 py-2 border-b border-violet-50">
                  <div className="flex items-start gap-1">
                    <button className="flex-1 text-left text-[13px] font-semibold leading-tight" onClick={() => !drink && setSheet({ p: l.p, acc: [l.qty], replace: true })}>{l.p.name}</button>
                    <button aria-label="Remove" onClick={() => addQty(l.p, 0, true)} className="-mt-1 -mr-1 w-7 h-7 grid place-items-center text-violet-300 text-lg active:text-red-600">×</button>
                  </div>
                  <div className="text-[11px] text-neutral-500 mt-0.5">{fmtQ(l.p.base_unit, l.qty)} × {inr(l.p.base_price)}/{l.p.base_unit}</div>
                  <div className="flex items-center justify-between mt-1.5">
                    {drink ? (
                      <div className="flex items-center bg-violet-50 rounded-lg">
                        <button onClick={() => addQty(l.p, l.qty - 1, true)} className="w-8 h-8 font-bold">−</button>
                        <span className="w-6 text-center text-sm font-semibold">{l.qty}</span>
                        <button onClick={() => addQty(l.p, 1)} className="w-8 h-8 font-bold">+</button>
                      </div>
                    ) : <button onClick={() => setSheet({ p: l.p, acc: [l.qty], replace: true })} className="text-[11px] font-semibold text-violet-700 bg-violet-50 rounded-md px-2 py-1.5">Edit</button>}
                    <span className="text-[15px] font-bold tabular-nums">{inr(price(l.p, l.qty))}</span>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="shrink-0 border-t border-violet-100 p-2.5 space-y-2" style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}>
            <div className="flex justify-between items-baseline"><span className="text-xs text-neutral-500">Total</span><span className="text-2xl font-extrabold tabular-nums">{inr(total)}</span></div>
            <button disabled={!cart.length} onClick={() => setPayOpen(true)} className="w-full h-10 rounded-lg bg-violet-600 text-white text-sm font-semibold whitespace-nowrap disabled:opacity-30 active:bg-violet-700">Bill Paid</button>
            <button disabled={!cart.length} onClick={() => setCart([])} className="w-full h-8 text-xs font-medium text-neutral-500 disabled:opacity-30">Clear bill</button>
          </div>
        </section>
      </main>

      {sheet && <QtySheet sheet={sheet} onClose={() => setSheet(null)} onAdd={q => { addQty(sheet.p, q, sheet.replace); setSheet(null) }} />}

      {payOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end" onClick={() => setPayOpen(false)}>
          <div className="w-full max-w-xl mx-auto bg-white rounded-t-3xl px-4 pt-3 space-y-4 shadow-2xl" style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }} onClick={e => e.stopPropagation()}>
            <div className="mx-auto w-10 h-1 rounded-full bg-violet-200" />
            <div className="text-center">
              <div className="text-xs text-neutral-500">Amount to collect</div>
              <div className="text-3xl font-extrabold tabular-nums">{inr(total)}</div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => pay('UPI')} className="h-24 rounded-2xl bg-violet-600 text-white flex flex-col items-center justify-center gap-2 shadow-md shadow-violet-300 active:scale-95 transition-transform">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></svg>
                <span className="text-sm font-semibold tracking-wide">UPI</span>
              </button>
              <button onClick={() => pay('CASH')} className="h-24 rounded-2xl bg-violet-50 border border-violet-200 text-violet-700 flex flex-col items-center justify-center gap-2 active:scale-95 transition-transform">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></svg>
                <span className="text-sm font-semibold tracking-wide">CASH</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function QtySheet({ sheet, onClose, onAdd }) {
  const { p } = sheet
  const [acc, setAcc] = useState(sheet.acc)
  const q = acc.reduce((a, b) => a + b, 0)
  return (
    <div className="fixed inset-0 z-40 bg-black/50 flex items-end" onClick={onClose}>
      <div className="w-full max-w-xl mx-auto h-[88dvh] bg-white rounded-t-3xl flex flex-col p-4 gap-3" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }} onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 shrink-0">
          <Thumb p={p} cls="w-11 h-11 rounded-lg" />
          <div className="flex-1 min-w-0">
            <div className="text-lg font-bold truncate">{p.name}</div>
            <div className="text-xs text-neutral-500">{inr(p.base_price)} / {p.base_qty !== 1 ? p.base_qty : ''}{p.base_unit}</div>
          </div>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full bg-violet-50 text-xl leading-none">×</button>
        </div>

        {/* quantity = primary, amount = secondary */}
        <div className="shrink-0 py-[30px] text-center rounded-2xl bg-violet-50">
          <div className="text-5xl font-extrabold tabular-nums leading-none">{q ? fmtQ(p.base_unit, q) : '0'}</div>
          <div className="mt-2 text-sm text-neutral-500 tabular-nums">Amount <b className="text-neutral-800">{inr(price(p, q))}</b></div>
        </div>

        <div className="shrink-0 grid grid-cols-3 gap-2">
          {QUICK[p.base_unit].slice(0, 6).map(v => (
            <button key={v} onClick={() => setAcc(a => [...a, v])} className="h-12 rounded-lg bg-white border border-violet-200 text-violet-800 text-base font-semibold active:bg-violet-600 active:text-white">{quickLabel(p.base_unit, v)}</button>
          ))}
        </div>

        <div className="mt-auto shrink-0 grid grid-cols-[auto_auto_1fr] gap-2">
          <button onClick={() => setAcc(a => a.slice(0, -1))} aria-label="Undo last" className="w-12 h-11 rounded-lg bg-violet-100 text-violet-700 text-lg font-semibold">⌫</button>
          <button onClick={() => setAcc([])} className="px-3 h-11 rounded-lg bg-violet-100 text-violet-700 text-sm font-semibold">Reset</button>
          <button disabled={!q && !sheet.replace} onClick={() => onAdd(q)} className="h-11 rounded-lg bg-violet-600 text-white font-semibold text-sm whitespace-nowrap disabled:opacity-30">{sheet.replace ? 'Update bill' : 'Add to bill'}</button>
        </div>
      </div>
    </div>
  )
}
