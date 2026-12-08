import { useEffect, useMemo, useState } from 'react'
import { sb, inr, fmtQ, PRODUCT_BUCKET } from './lib'
import InstallButton from './pwa/InstallButton'

const blank = { name: '', category: 'Dairy', image_url: '', base_unit: 'L', base_qty: 1, base_price: 0, active: true }
const Thumb = ({ p, cls }) => p.image_url
  ? <img src={p.image_url} alt="" className={`${cls} object-cover`} />
  : <div className={`${cls} grid place-items-center bg-violet-50 text-violet-300 font-semibold`}>{p.name[0]}</div>

export default function Admin({ onBack }) {
  const [tab, setTab] = useState('menu')
  return (
    <div className="min-h-dvh bg-violet-50 text-neutral-900">
      <header className="sticky top-0 z-10 bg-white text-neutral-900 border-b border-violet-100">
        <div className="h-14 flex items-center justify-between px-3">
          <button onClick={onBack} className="h-8 px-3 rounded-lg bg-violet-100 text-violet-700 text-sm font-medium whitespace-nowrap">‹ POS</button>
          <span className="font-semibold">Admin</span>
          <div className="flex items-center gap-1">
          <InstallButton compact className="h-8 w-8 grid place-items-center rounded-lg bg-violet-100 text-violet-700" />
          <button onClick={() => sb.auth.signOut()} className="h-8 px-3 rounded-lg text-sm text-neutral-500 whitespace-nowrap">Sign out</button>
          </div>
        </div>
        <div className="px-3 pb-3">
          <div className="grid grid-cols-2 bg-violet-100 rounded-lg p-1">
            {[['menu', 'Menu'], ['reports', 'Reports']].map(([t, l]) => (
              <button key={t} onClick={() => setTab(t)} className={`py-1.5 rounded-md text-sm font-semibold ${tab === t ? 'bg-violet-600 text-white' : 'text-violet-700'}`}>{l}</button>
            ))}
          </div>
        </div>
      </header>
      <div className="p-3 max-w-3xl mx-auto pb-10">{tab === 'menu' ? <Menu /> : <Reports />}</div>
    </div>
  )
}

function Menu() {
  const [list, setList] = useState([]), [f, setF] = useState(null)
  const load = async () => { const { data } = await sb.from('products').select('*').order('category').order('name'); setList(data || []) }
  useEffect(() => { load() }, [])
  const set = k => e => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const save = async () => {
    const { id, created_at, ...r } = f
    r.base_qty = +r.base_qty; r.base_price = +r.base_price
    if (!r.name || !(r.base_qty > 0)) return alert('Name and base quantity are required')
    const { error } = id ? await sb.from('products').update(r).eq('id', id) : await sb.from('products').insert(r)
    if (error) return alert(error.message)
    setF(null); load()
  }
  const upload = async e => {
    const file = e.target.files[0]; if (!file) return
    const path = `${Date.now()}-${file.name.replace(/\s+/g, '_')}`
    const { error } = await sb.storage.from(PRODUCT_BUCKET).upload(path, file)
    if (error) return alert(error.message)
    setF({ ...f, image_url: sb.storage.from(PRODUCT_BUCKET).getPublicUrl(path).data.publicUrl })
  }
  const toggle = async p => { await sb.from('products').update({ active: !p.active }).eq('id', p.id); load() }
  const inp = 'w-full h-11 border border-violet-200 rounded-xl px-3 bg-white'
  return (
    <div className="space-y-4">
      <button onClick={() => setF({ ...blank })} className="w-full h-10 rounded-lg bg-violet-600 text-white text-sm font-semibold">+ Add product</button>
      {['Dairy', 'Sweets', 'Drinks'].map(c => (
        <div key={c} className="space-y-2">
          <h3 className="text-sm font-semibold text-neutral-500 px-1">{c}</h3>
          <div className="bg-white rounded-2xl divide-y divide-violet-50 overflow-hidden">
            {list.filter(p => p.category === c).map(p => (
              <div key={p.id} className={`p-3 flex items-center gap-3 ${p.active ? '' : 'opacity-50'}`}>
                <Thumb p={p} cls="w-11 h-11 rounded-lg shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate">{p.name}</div>
                  <div className="text-xs text-neutral-500">{inr(p.base_price)} / {p.base_qty}{p.base_unit}</div>
                </div>
                <button onClick={() => toggle(p)} className={`h-8 px-3 rounded-full text-xs font-semibold whitespace-nowrap ${p.active ? 'bg-violet-600 text-white' : 'bg-violet-100 text-violet-700'}`}>{p.active ? 'Active' : 'Off'}</button>
                <button onClick={() => setF(p)} className="h-8 px-3 rounded-lg border border-violet-200 text-xs font-semibold">Edit</button>
              </div>
            ))}
            {!list.some(p => p.category === c) && <p className="p-4 text-sm text-violet-300">No products yet</p>}
          </div>
        </div>
      ))}
      {f && (
        <div className="fixed inset-0 z-30 bg-black/50 flex items-end sm:items-center justify-center" onClick={() => setF(null)}>
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-4 space-y-3 max-h-[92dvh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h2 className="font-bold text-lg">{f.id ? 'Edit product' : 'New product'}</h2>
            <input className={inp} placeholder="Name" value={f.name} onChange={set('name')} />
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-neutral-500 space-y-1 block">Category<select className={inp} value={f.category} onChange={set('category')}><option>Dairy</option><option>Sweets</option><option>Drinks</option></select></label>
              <label className="text-xs text-neutral-500 space-y-1 block">Base unit<select className={inp} value={f.base_unit} onChange={set('base_unit')}><option value="L">Litre</option><option value="kg">Kilogram</option><option value="pc">Piece</option></select></label>
              <label className="text-xs text-neutral-500 space-y-1 block">Base quantity<input type="number" step="any" className={inp} value={f.base_qty} onChange={set('base_qty')} /></label>
              <label className="text-xs text-neutral-500 space-y-1 block">Base price (₹)<input type="number" step="any" className={inp} value={f.base_price} onChange={set('base_price')} /></label>
            </div>
            <div className="flex items-center gap-3">
              {f.image_url && <img src={f.image_url} alt="" className="w-14 h-14 rounded-lg object-cover" />}
              <input type="file" accept="image/*" onChange={upload} className="text-sm w-full" />
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.active} onChange={set('active')} className="w-5 h-5" /> Show on POS</label>
            <div className="grid grid-cols-2 gap-2"><button onClick={() => setF(null)} className="h-10 rounded-lg bg-violet-100 text-violet-700 text-sm font-semibold">Cancel</button><button onClick={save} className="h-10 rounded-lg bg-violet-600 text-white text-sm font-semibold">Save</button></div>
          </div>
        </div>
      )}
    </div>
  )
}

const ymd = d => d.toLocaleDateString('en-CA')

function Reports() {
  const [from, setFrom] = useState(ymd(new Date())), [to, setTo] = useState(ymd(new Date())), [rows, setRows] = useState([])
  const [pre, setPre] = useState(1)
  const preset = n => { const d = new Date(); d.setDate(d.getDate() - n + 1); setFrom(ymd(d)); setTo(ymd(new Date())); setPre(n) }
  useEffect(() => {
    sb.from('orders').select('id,total,payment_method,created_at,order_items(name,category,unit,qty,amount)')
      .gte('created_at', new Date(from + 'T00:00:00').toISOString()).lte('created_at', new Date(to + 'T23:59:59').toISOString())
      .then(({ data }) => setRows(data || []))
  }, [from, to])

  const a = useMemo(() => {
    const day = {}, prod = {}, cat = {}, hr = Array(24).fill(0), pay = { UPI: 0, CASH: 0 }; let tot = 0
    rows.forEach(o => {
      tot += +o.total; pay[o.payment_method] += +o.total
      const dt = new Date(o.created_at); day[ymd(dt)] = (day[ymd(dt)] || 0) + +o.total; hr[dt.getHours()] += +o.total
      o.order_items.forEach(i => {
        prod[i.name] = prod[i.name] || { amt: 0, qty: 0, unit: i.unit }; prod[i.name].amt += +i.amount; prod[i.name].qty += +i.qty
        cat[i.category] = (cat[i.category] || 0) + +i.amount
      })
    })
    const best = Object.entries(prod).sort((x, y) => y[1].amt - x[1].amt)
    return { tot, day: Object.entries(day).sort(), best, cat, pay, bills: rows.length, avg: rows.length ? tot / rows.length : 0, peak: tot ? hr.indexOf(Math.max(...hr)) : null }
  }, [rows])

  const max = Math.max(1, ...a.day.map(d => d[1]))
  const upiPct = a.tot ? Math.round((a.pay.UPI / a.tot) * 100) : 0
  const Card = ({ title, children }) => <div className="bg-white rounded-2xl p-4 space-y-3"><div className="text-sm font-semibold">{title}</div>{children}</div>
  const Tile = ({ l, v }) => <div className="bg-white rounded-2xl p-3"><div className="text-xs text-neutral-500">{l}</div><div className="text-xl font-bold tabular-nums mt-0.5">{v}</div></div>
  return (
    <div className="space-y-3">
      <div className="bg-white rounded-2xl p-3 space-y-2">
        <div className="grid grid-cols-3 gap-1 bg-violet-50 rounded-xl p-1">
          {[['Today', 1], ['7 days', 7], ['30 days', 30]].map(([l, n]) => <button key={l} onClick={() => preset(n)} className={`py-2 rounded-lg text-sm font-semibold whitespace-nowrap ${pre === n ? 'bg-violet-600 text-white' : 'text-violet-700'}`}>{l}</button>)}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-neutral-500 block">From<input type="date" value={from} onChange={e => { setFrom(e.target.value); setPre(0) }} className="w-full h-11 border border-violet-200 rounded-xl px-2 text-sm mt-1" /></label>
          <label className="text-xs text-neutral-500 block">To<input type="date" value={to} onChange={e => { setTo(e.target.value); setPre(0) }} className="w-full h-11 border border-violet-200 rounded-xl px-2 text-sm mt-1" /></label>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Tile l="Sales" v={inr(a.tot)} /><Tile l="Bills" v={a.bills} /><Tile l="Average bill" v={inr(a.avg)} /><Tile l="Peak hour" v={a.peak === null ? '–' : `${a.peak}:00`} />
      </div>
      <Card title="Sales trend">
        <div className="flex items-end gap-1 h-32 overflow-x-auto">
          {a.day.map(([d, v]) => <div key={d} className="flex-1 min-w-[20px] h-full flex flex-col justify-end items-center" title={`${d}: ${inr(v)}`}>
            <div className="w-full bg-violet-500 rounded-t" style={{ height: `${(v / max) * 88}%` }} /><span className="text-[10px] text-violet-300 mt-1">{d.slice(8)}</span></div>)}
          {!a.day.length && <p className="text-violet-300 text-sm m-auto">No sales in this range</p>}
        </div>
      </Card>
      <Card title="Best sellers">
        {a.best.length ? a.best.slice(0, 8).map(([n, v]) => <div key={n} className="flex justify-between gap-2 text-sm"><span className="truncate">{n} <span className="text-violet-300">{fmtQ(v.unit, v.qty)}</span></span><b className="tabular-nums">{inr(v.amt)}</b></div>) : <p className="text-sm text-violet-300">Nothing sold yet</p>}
      </Card>
      <Card title="Payments">
        <div className="h-3 rounded-full overflow-hidden flex bg-violet-100"><div className="bg-violet-600" style={{ width: `${upiPct}%` }} /></div>
        <div className="flex justify-between text-sm"><span>UPI <b>{inr(a.pay.UPI)}</b></span><span>Cash <b>{inr(a.pay.CASH)}</b></span></div>
      </Card>
      <Card title="By category">
        {Object.keys(a.cat).length ? Object.entries(a.cat).map(([c, v]) => <div key={c} className="flex justify-between text-sm"><span>{c}</span><span><b className="tabular-nums">{inr(v)}</b> <span className="text-violet-300">{Math.round(v / a.tot * 100)}%</span></span></div>) : <p className="text-sm text-violet-300">Nothing sold yet</p>}
      </Card>
      {a.best.length > 0 && (
        <Card title="Insights">
          <ul className="text-sm space-y-1.5 text-violet-800 list-disc pl-4">
            <li>{a.best[0][0]} is the top earner at {inr(a.best[0][1].amt)}.</li>
            {a.best.length > 2 && <li>{a.best[a.best.length - 1][0]} sells least — consider a promotion or removing it.</li>}
            <li>{upiPct}% of sales came through UPI. Busiest hour is {a.peak}:00.</li>
          </ul>
        </Card>
      )}
    </div>
  )
}
