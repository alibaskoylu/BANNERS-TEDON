import { supabase } from './supabase.js';

const dynamicRoot = document.getElementById('dynamic-content');
let allData = { cats: [], prods: [] };

function el(tag, attrs = {}, children = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  for (const c of [].concat(children)) {
    if (c == null) continue;
    e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return e;
}

function formatTRY(val) {
  const n = Number(val || 0);
  try { return n.toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' }); }
  catch (e) { return (n + ' ₺'); }
}

// --- MODAL (popup/banner) ---
function ensureModalRoot() {
  let root = document.getElementById('product-modal-root');
  if (root) return root;
  root = document.createElement('div');
  root.id = 'product-modal-root';
  root.style.position = 'fixed';
  root.style.inset = '0';
  root.style.display = 'none';
  root.style.alignItems = 'center';
  root.style.justifyContent = 'center';
  root.style.background = 'rgba(0,0,0,.55)';
  root.style.zIndex = '9999';
  document.body.appendChild(root);
  root.addEventListener('click', (e)=>{
    if(e.target === root) closeModal();
  });
  return root;
}
function openModal(content) {
  const root = ensureModalRoot();
  root.innerHTML = '';
  const card = document.createElement('div');
  card.style.width = 'min(940px, 92vw)';
  card.style.background = "#f8f8f8";
  card.style.border = '1px solid rgba(255,255,255,.12)';
  card.style.borderRadius = '16px';
  card.style.boxShadow = '0 12px 36px rgba(0,0,0,.6)';
  card.style.overflow = 'hidden';

  const top = document.createElement('div');
  top.style.display = 'flex';
  top.style.gap = '16px';
  top.style.padding = '16px';

  const left = document.createElement('div');
  left.style.flex = '0 0 320px';
  const img = document.createElement('img');
  img.style.width = '100%';
  img.style.height = '260px';
  img.style.objectFit = 'cover';
  left.appendChild(img);

  const right = document.createElement('div');
  right.style.flex = '1';
  right.appendChild(content);

  top.appendChild(left);
  top.appendChild(right);

  const bottom = document.createElement('div');
  bottom.style.textAlign = 'right';
  bottom.style.padding = '10px 16px 16px';
  const closeBtn = document.createElement('button');
  closeBtn.textContent = 'Kapat';
  closeBtn.style.padding = '10px 14px';
  closeBtn.style.borderRadius = '12px';
  closeBtn.style.border = '1px solid rgba(255,255,255,.15)';
  closeBtn.style.background = 'linear-gradient(135deg,#37474f,#263238)';
  closeBtn.style.color = '#fff';
  closeBtn.style.cursor = 'pointer';
  closeBtn.addEventListener('click', closeModal);
  bottom.appendChild(closeBtn);

  card.appendChild(top);
  card.appendChild(bottom);
  root.appendChild(card);
  root.style.display = 'flex';

  return { imgEl: img };
}
function closeModal() {
  const root = document.getElementById('product-modal-root');
  if (root) root.style.display = 'none';
}

// --- RENDER HELPERS ---
function renderCategory(cat, products, byIdCategoryName) {
  const kategori = el('div', { class: 'kategori' });
  const header = el('div', { class: 'kategori-header' }, [
    document.createTextNode(cat.name || 'Kategori'),
    el('span', { class: 'ok' }, ['▶'])
  ]);
  const list = el('div', { class: 'urunler', style: 'display:none;' });

  header.addEventListener('click', () => {
    const opened = list.style.display !== 'none';
    list.style.display = opened ? 'none' : 'grid';
    header.querySelector('.ok').textContent = opened ? '▶' : '▼';
  });

  if (!products || products.length === 0) {
    const empty = el('div', { class: 'urun' }, [
      el('p', {}, ['Ürün bulunamadı'])
    ]);
    list.appendChild(empty);
  } else {
    for (const p of products) {
      const card = el('div', { class: 'urun', onclick: () => showProduct(p, byIdCategoryName) });
      const img = el('img', { src: p.image_url || '', alt: p.name || 'Ürün' });
      const name = el('p', { class: 'urun-name' }, [p.name || '']);
      const subtitle = el('p', { class: 'urun-subtitle' }, [p.subtitle || '']);
      const price = el('p', { class: 'urun-price' }, [formatTRY(p.price)]);

      // Keep base look; just stack new subtitle text
      card.appendChild(img);
      card.appendChild(name);
      if (p.subtitle) card.appendChild(subtitle);
      card.appendChild(price);
      list.appendChild(card);
    }
  }

  kategori.appendChild(header);
  kategori.appendChild(list);
  return kategori;
}

function renderAll(searchText = '') {
  const text = searchText.toLowerCase().trim();
  dynamicRoot.innerHTML = '';

  const cats = allData.cats || [];
  const prods = allData.prods || [];

  const byCat = new Map();
  const byIdCategoryName = new Map();
  for (const c of cats) {
    byCat.set(c.id, []);
    byIdCategoryName.set(c.id, c.name);
  }
  for (const p of prods) {
    if (!byCat.has(p.category_id)) byCat.set(p.category_id, []);
    byCat.get(p.category_id).push(p);
  }

  for (const c of cats) {
    let products = byCat.get(c.id) || [];
    if (text) {
      products = products.filter(p => (p.name || '').toLowerCase().includes(text) || (p.subtitle || '').toLowerCase().includes(text));
    }
    const catNode = renderCategory(c, products, byIdCategoryName);
    dynamicRoot.appendChild(catNode);
  }
}

function showProduct(p, byIdCategoryName) {
  const content = document.createElement('div');

  const title = document.createElement('h2');
  title.textContent = p.name || '';
  title.style.margin = '0 0 4px 0';
  title.style.fontSize = '20px';

  const subtitle = document.createElement('div');
  subtitle.textContent = p.subtitle || '';
  subtitle.style.opacity = '.9';
  subtitle.style.marginBottom = '8px';

  const cat = document.createElement('div');
  cat.textContent = 'Kategori: ' + (byIdCategoryName.get(p.category_id) || '-');
  cat.style.fontSize = '13px';
  cat.style.color = '#c8e6c9';
  cat.style.marginBottom = '8px';

  const price = document.createElement('div');
  price.textContent = formatTRY(p.price);
  price.style.fontWeight = '700';
  price.style.marginBottom = '10px';

  const desc = document.createElement('div');
  desc.textContent = p.description || '';
  desc.style.lineHeight = '1.6';
  desc.style.fontSize = '14px';

  content.appendChild(title);
  if (p.subtitle) content.appendChild(subtitle);
  content.appendChild(cat);
  content.appendChild(price);
  content.appendChild(desc);

  const { imgEl } = openModal(content);
  imgEl.src = p.image_url || '';
  imgEl.alt = p.name || 'Ürün';
}

async function loadData() {
  const { data: cats, error: catErr } = await supabase.from('categories').select('*').order('id', { ascending: true });
  const { data: prods, error: prodErr } = await supabase.from('products').select('id,name,subtitle,price,description,image_url,category_id').order('id', { ascending: true });

  if (catErr) {
    dynamicRoot.innerHTML = '<p style="color:#b71c1c">Kategoriler yüklenemedi: ' + catErr.message + '</p>';
    return;
  }
  if (prodErr) console.error(prodErr);

  allData = { cats: cats || [], prods: prods || [] };
  renderAll();
}

document.addEventListener('DOMContentLoaded', async () => {
  const searchBar = document.createElement('div');
  searchBar.style.textAlign = 'center';
  searchBar.style.margin = '20px 0';
  searchBar.innerHTML = '<input type="text" id="searchBox" placeholder="Ürün ara..." style="width:60%;max-width:400px;padding:10px;border-radius:12px;border:1px solid #ccc;">';
  dynamicRoot.parentNode.insertBefore(searchBar, dynamicRoot);
  document.getElementById('searchBox').addEventListener('input', (e) => renderAll(e.target.value));
  await loadData();
});
