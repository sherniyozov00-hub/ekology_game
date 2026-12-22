declare const __YIG__: string;
// O'yindan oldingi do'kon: traktor va vositalar. Bori ochiq, yo'g'i qulf bilan, tangaga sotib olinadi.
import { BIGGER, PAINTS, TOOLS, TRACTORS, UPS, type ToolId, type UpId } from './config';
import { buyUp, buyTool, buyTractor, isBig, useTool, type Farm } from './farm';

const svg = (d: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
const LOCK = svg('<path d="M14 22v-7a10 10 0 0 1 20 0v7" fill="none" stroke="#f3ead9" stroke-width="5"/><rect x="8" y="21" width="32" height="23" rx="6" fill="#ffc42e"/><circle cx="24" cy="31" r="4" fill="#4a2e17"/><path d="M24 32v6" stroke="#4a2e17" stroke-width="4" stroke-linecap="round"/>');
const TICK = svg('<circle cx="24" cy="24" r="21" fill="#4ea63a"/><path d="M14 25l7 7 14-15" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>');
/** Ko'rgazmada turgan narsa: qaysi traktor, qaysi vosita va u kattami */
export interface Look { tractor: number; tool: ToolId | null; big: boolean }
type Item = { kind: 'tractor'; i: number } | { kind: 'tool'; t: ToolId; big: boolean } | { kind: 'up'; u: UpId };
type Tab = Item['kind'];
const ORDER = TRACTORS.map((_, i) => i).sort((a, b) => TRACTORS[a].price - TRACTORS[b].price);
const IDS = Object.keys(TOOLS) as ToolId[];

export class Shop {
  open = false; look: Look = { tractor: 0, tool: null, big: false }; private tab: Tab = 'tractor'; private item: Item = { kind: 'tractor', i: 0 }; private el: HTMLElement; private sure = false;
  constructor(app: HTMLElement, private fm: () => Farm, private pic: Record<string, string>, private coin: string, private on: { change(): void; play(): void; sound(ok: boolean, buy?: boolean): void }) {
    app.insertAdjacentHTML('beforeend', `<div id="shop" hidden><div class="sh-top"><b>Toza ferma<small>Yangilangan: ${__YIG__}</small></b><div class="sh-r"><button id="sh-hd" aria-label="Tasvir tiniqligi" title="Tasvir tiniqligi">HD</button><button id="sh-new" aria-label="Yangidan boshlash" title="Yangidan boshlash"><svg viewBox="0 0 24 24"><path d="M5 12a7 7 0 1 0 2.300-5.200M5 3.500V8h4.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="pill" id="sh-coins">${coin}<span></span></div></div></div>
      <div class="sh-info"><h2></h2><p></p><div class="sh-bars"></div><div class="sh-paint"></div><button class="sh-do"></button></div>
      <div class="sh-low"><div class="sh-tabs" role="tablist"><button data-tab="tractor" role="tab">Traktorlar</button><button data-tab="tool" role="tab">Vositalar</button><button data-tab="up" role="tab">Ferma</button></div><div class="sh-row"></div><button class="sh-play">O'ynash</button></div></div>`);
    this.el = app.querySelector('#shop')!; const q = (s: string) => this.el.querySelector<HTMLElement>(s)!;
    this.el.querySelectorAll<HTMLElement>('[data-tab]').forEach(b => { b.onclick = () => { this.tab = b.dataset.tab as Tab; const f = this.fm(); this.show(this.tab === 'up' ? { kind: 'up', u: 'pump' } : this.tab === 'tractor' ? { kind: 'tractor', i: f.tractor } : { kind: 'tool', t: f.tool, big: isBig(f, f.tool) }); on.sound(true); }; });
    q('.sh-row').onclick = e => { const b = (e.target as Element).closest<HTMLElement>('[data-n]'); if (b) { this.pick(this.items()[Number(b.dataset.n)]); } };
    q('.sh-paint').onclick = e => { const b = (e.target as Element).closest<HTMLElement>('[data-c]'); if (b) { const f = this.fm(); f.paints[this.look.tractor] = Number(b.dataset.c); on.sound(true); on.change(); this.draw(); } };
    q('.sh-do').onclick = () => this.act(); q('.sh-play').onclick = () => { this.open = false; this.el.hidden = true; on.play(); };
  }
  start() { this.open = true; this.el.hidden = false; this.tab = 'tractor'; this.show({ kind: 'tractor', i: this.fm().tractor }); }
  private items(): Item[] { return this.tab === 'up' ? (Object.keys(UPS) as UpId[]).map((u): Item => ({ kind: 'up', u })) : this.tab === 'tractor' ? ORDER.map((i): Item => ({ kind: 'tractor', i })) : IDS.flatMap((t): Item[] => [{ kind: 'tool', t, big: false }, { kind: 'tool', t, big: true }]); }
  private has(it: Item) { const f = this.fm(); return it.kind === 'up' ? f.up.includes(it.u) : it.kind === 'tractor' ? f.garage.includes(it.i) : !it.big || f.big.includes(it.t); }
  private inUse(it: Item) { const f = this.fm(); return it.kind === 'up' ? f.up.includes(it.u) : it.kind === 'tractor' ? f.tractor === it.i : isBig(f, it.t) === it.big; }
  private price(it: Item) { return it.kind === 'up' ? UPS[it.u].price : it.kind === 'tractor' ? TRACTORS[it.i].price : BIGGER[it.t].price; }
  /** Bori bosilsa darrov tanlanadi, qulflangani faqat ko'rsatiladi */
  private pick(it: Item) { const f = this.fm(); if (this.has(it)) { if (it.kind === 'tractor') f.tractor = it.i; else if (it.kind === 'tool') { useTool(f, it.t, it.big); f.tool = it.t; } } this.on.sound(true); this.show(it); }
  private show(it: Item) { this.item = it; this.sure = false; const f = this.fm(); this.look = it.kind === 'tractor' ? { tractor: it.i, tool: null, big: false } : it.kind === 'up' ? { tractor: f.tractor, tool: null, big: false } : { tractor: f.tractor, tool: it.t, big: it.big }; this.on.change(); this.draw(); this.el.querySelector('.sh-card.on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  private act() {
    const it = this.item, f = this.fm(); if (this.has(it)) return;
    if (f.coins < this.price(it)) { this.on.sound(false); return; }
    if (!this.sure) { this.sure = true; this.on.sound(true); this.draw(); return; } // tasodifan bosib qo'ymaslik uchun ikki marta so'raladi
    if (it.kind === 'tractor') buyTractor(f, it.i); else if (it.kind === 'up') buyUp(f, it.u); else { buyTool(f, it.t); f.tool = it.t; } this.on.sound(true, true); this.show(it);
  }
  private draw() {
    const f = this.fm(), it = this.item, q = (s: string) => this.el.querySelector<HTMLElement>(s)!, own = this.has(it), price = this.price(it);
    q('#sh-coins span').textContent = `${f.coins}`; this.el.querySelectorAll<HTMLElement>('[data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === this.tab); b.setAttribute('aria-selected', String(b.dataset.tab === this.tab)); });
    q('.sh-row').innerHTML = this.items().map((o, n) => { const has = this.has(o), name = o.kind === 'up' ? UPS[o.u].name : o.kind === 'tractor' ? TRACTORS[o.i].name : o.big ? BIGGER[o.t].name : TOOLS[o.t].name, img = this.pic[o.kind === 'up' ? `up-${o.u}` : o.kind === 'tractor' ? `t${o.i}` : o.t + (o.big ? '+' : '')], on = JSON.stringify(o) === JSON.stringify(it); return `<button class="sh-card${on ? ' on' : ''}${has ? '' : ' lock'}" data-n="${n}" aria-label="${name}${has ? '' : ', qulflangan'}"><img src="${img}" alt=""><span>${name}</span>${has ? (this.inUse(o) ? `<i class="mk">${TICK}</i>` : '') : `<i class="mk">${LOCK}</i><em class="${f.coins < this.price(o) ? 'poor' : ''}">${this.coin}${this.price(o)}</em>`}</button>`; }).join('');
    const tr = it.kind === 'tractor' ? TRACTORS[it.i] : null, big = it.kind === 'tool' && it.big;
    q('h2').textContent = it.kind === 'up' ? UPS[it.u].name : it.kind === 'tractor' ? tr!.name : big ? BIGGER[it.t].name : TOOLS[it.t].name; q('p').textContent = it.kind === 'up' ? UPS[it.u].about : it.kind === 'tractor' ? tr!.about : big ? BIGGER[it.t].about : it.t === 'cart' ? "8 ta press yoki yashik sig'adi" : `${TOOLS[it.t].half * 2} metr kenglikda ishlaydi`;
    const bar = (n: string, v: number) => `<div><span>${n}</span><i><b style="width:${Math.round(Math.min(1, v) * 100)}%"></b></i></div>`;
    q('.sh-bars').innerHTML = it.kind === 'up' ? '' : tr ? bar('Kuch', tr.power / 2.4) + bar('Tezlik', tr.top / 1.35) + bar('Burilish', tr.turn / 1.15) + bar('Tishlash', tr.grip / 1.6) : it.kind === 'tool' && it.t === 'cart' ? bar("Sig'im", big ? 1 : 8 / 14) : bar('Kenglik', (it.kind === 'tool' ? (big ? BIGGER[it.t].half : TOOLS[it.t].half) : 0) / 5);
    q('.sh-paint').innerHTML = tr && own ? PAINTS.map((c, i) => `<button data-c="${i}" class="${f.paints[(it as { i: number }).i] === i ? 'on' : ''}" aria-label="Rang ${i + 1}" style="--c:#${c.toString(16).padStart(6, '0')}"><i></i></button>`).join('') : '';
    const b = q('.sh-do') as HTMLButtonElement, poor = f.coins < price; b.style.display = own ? 'none' : ''; b.className = `sh-do${poor ? ' poor' : ''}${this.sure ? ' sure' : ''}`; b.innerHTML = own ? '' : poor ? `${this.coin}<span>Yana ${price - f.coins} kerak</span>` : this.sure ? `${this.coin}<span>${price} ga olaymi?</span>` : `${this.coin}<span>${price} Sotib olish</span>`;
  }
}
