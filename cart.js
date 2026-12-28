// Número del restaurante con código de país, sin el signo +.
const restaurantPhone = '51934181908';
const menu = [
  { name: 'Para uno', price: 22, detail: '6 alitas', flavors: 1 },
  { name: 'Para dos', price: 39, detail: '12 alitas', flavors: 2 },
  { name: 'Para compartir', price: 69, detail: '24 alitas', flavors: 4 },
  { name: 'Chicha morada', price: 6, detail: 'Vaso de 400 ml', flavors: 0 }
];
const flavors = ['Acevichada', 'BBQ', 'Honey Mustard', 'Crispy', 'Teriyaki'];
const cart = [];
const byId = id => document.getElementById(id);
const dialog = byId('cart');
const items = byId('items');
const price = amount => 'S/ ' + amount;
const total = () => cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function whatsappLink(link, message) {
  link.href = 'https://wa.me/' + restaurantPhone + '?text=' + encodeURIComponent(message);
  link.textContent = restaurantPhone ? 'Abrir WhatsApp' : 'Elegir contacto en WhatsApp';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
}

const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
const cartButton = byId('open-cart');
const flights = new Set();

function rollPrice(node, amount, previous = 0) {
  node.classList.remove('price-roll');
  node.textContent = price(amount);
  node.removeAttribute('aria-label');
  if (!motion.matches || previous === amount) return;
  node.setAttribute('aria-label', price(amount));
  node.className = 'price-roll';
  node.textContent = 'S/\u00a0';
  const digits = String(amount);
  const from = String(previous).padStart(digits.length, '0').slice(-digits.length);
  const direction = amount > previous ? 1 : -1;
  for (let i = 0; i < digits.length; i++) {
    const slot = element('span', '', 'digit');
    slot.setAttribute('aria-hidden', 'true');
    const strip = element('span');
    let digit = Number(from[i]);
    strip.append(element('i', String(digit)));
    while (digit !== Number(digits[i])) {
      digit = (digit + direction + 10) % 10;
      strip.append(element('i', String(digit)));
    }
    slot.append(strip);
    node.append(slot);
    if (strip.childElementCount === 1) continue;
    const distance = -1.25 * (strip.childElementCount - 1);
    const animation = strip.animate([
      { transform: 'translateY(0)' },
      { transform: 'translateY(' + distance + 'em)' }
    ], { duration: 360, easing });
    animation.onfinish = () => {
      if (!node.contains(slot)) return;
      node.classList.remove('price-roll');
      node.removeAttribute('aria-label');
      node.textContent = price(amount);
    };
  }
}

const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    reveal.unobserve(entry.target);
    if (!motion.matches) continue;
    const rows = entry.target.querySelectorAll('.row');
    rows.forEach((row, index) => {
      row.animate([
        { opacity: 0, transform: 'translateY(14px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 300, delay: index * 60, easing, fill: 'backwards' });
      rollPrice(row.querySelector('b'), menu[index].price);
    });
  }
});

function flyToCart(button) {
  const source = button.getBoundingClientRect();
  const target = cartButton.getBoundingClientRect();
  const image = element('img', '', 'flight');
  image.alt = '';
  image.src = 'alita-carta.webp';
  const x = source.left + source.width / 2;
  const y = source.top + source.height / 2;
  const dx = target.left + target.width / 2 - x;
  const dy = target.top + target.height / 2 - y;
  image.style.left = x - 38 + 'px';
  image.style.top = y - 38 + 'px';
  document.body.append(image);
  const animation = image.animate([
    { transform: 'translate(0,0) scale(.96)', opacity: 1 },
    { transform: 'translate(' + dx*.48 + 'px,' + (dy*.5-52) + 'px) scale(.78)', opacity: 1 },
    { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.24)', opacity: 0 }
  ], { duration: 400, easing, delay: 80, fill: 'backwards' });
  button.animate([{ transform: 'scale(.96)' }, { transform: 'scale(.96)' }], {
    duration: 80
  });
  flights.add(animation);
  animation.oncancel = animation.onfinish = () => {
    image.remove();
    flights.delete(animation);
  };
}

function addProduct(product, selected, button) {
  const flavor = selected.join(' + ');
  const existing = cart.find(item => item.product === product && item.flavor === flavor);
  if (existing) existing.quantity++;
  else cart.push({ product, flavor, quantity: 1 });
  updateCartCount();
  if (motion.matches && product.flavors) flyToCart(button);
}

function updateCartCount() {
  byId('cart-count').textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
}

for (const product of menu) {
  const row = element('article', '', 'row');
  const info = element('div');
  const heading = element('h3', product.name + ' ');
  heading.append(element('b', price(product.price)));
  const detail = product.detail + (product.flavors ? ' · Papas y ensalada' : '');
  info.append(heading, element('p', detail));
  const selectors = [];
  for (let i = 0; i < product.flavors; i++) {
    const select = element('select');
    select.setAttribute('aria-label', product.name + ', sabor ' + (i + 1));
    for (const flavor of flavors) select.add(new Option(flavor, flavor));
    select.selectedIndex = i;
    selectors.push(select);
    info.append(select);
  }
  const add = element('button', '+ Agregar', 'pill');
  add.type = 'button';
  add.setAttribute('aria-label', 'Agregar ' + product.name);
  add.onclick = () => addProduct(product, selectors.map(select => select.value), add);
  row.append(info, add);
  byId('products').append(row);
}
reveal.observe(byId('products'));

function changeQuantity(index, delta, control) {
  cart[index].quantity += delta;
  const removed = cart[index].quantity <= 0;
  if (removed) cart.splice(index, 1);
  renderCart();
  const row = items.children[Math.min(index, cart.length - 1)];
  if (row) row.querySelectorAll('button')[control].focus();
  else byId('close-cart').focus();
}

function renderCart() {
  items.replaceChildren();
  if (!cart.length) items.append(element('p', 'Tu carrito está vacío. Elige un plato de la carta.'));
  cart.forEach((item, index) => {
    const { product, flavor, quantity } = item;
    const row = element('div', '', 'row');
    const info = element('div');
    const detail = [flavor, price(product.price) + ' c/u'].filter(Boolean).join(' · ');
    info.append(element('h3', product.name), element('p', detail));
    const controls = element('div', '', 'qty');
    const label = [product.name, flavor].filter(Boolean).join(', ');
    const actions = [
      ['−', 'Restar una unidad de ', -1],
      ['+', 'Sumar una unidad de ', 1],
      ['Quitar', 'Quitar del carrito ', -quantity]
    ];
    actions.forEach(([text, action, delta], i) => {
      const button = element('button', text);
      button.type = 'button';
      button.setAttribute('aria-label', action + label);
      button.onclick = () => changeQuantity(index, delta, i);
      if (i === 1) controls.append(element('span', String(quantity)));
      controls.append(button);
    });
    const subtotal = element('b');
    rollPrice(subtotal, quantity * product.price, item.lastPrice);
    item.lastPrice = quantity * product.price;
    row.append(info, controls, subtotal);
    items.append(row);
  });
  updateCartCount();
  const amount = total();
  const totalNode = byId('total');
  const previous = Number(totalNode.dataset.amount || 0);
  totalNode.dataset.amount = amount;
  rollPrice(totalNode, amount, previous);
  byId('review').disabled = !cart.length;
  byId('checkout').hidden = !cart.length;
  byId('summary').hidden = true;
}

function openCart() {
  for (const animation of flights) animation.cancel();
  renderCart();
  dialog.showModal();
  byId('close-cart').focus();
  if (!motion.matches) return;
  const panel = dialog.querySelector('.cart-panel');
  // Respuesta de un resorte de masa 1, rigidez 300 y amortiguación 20.
  const spring = Array.from({ length: 25 }, (_, index) => {
    const t = index * .01;
    const scale = 1 + .04 * Math.exp(-10*t) *
      (Math.cos(Math.sqrt(200)*t) + Math.sin(Math.sqrt(200)*t)/Math.sqrt(2));
    return { transform: 'scale(' + (index === 24 ? 1 : scale) + ')' };
  });
  dialog.animate([{ translate: '100% 0' }, { translate: '0 0' }], {
    duration: 250, easing
  });
  dialog.animate(spring, { duration: 240, delay: 250, fill: 'backwards' });
  panel.animate([
    { transform: 'translateX(8px)' },
    { transform: 'translateX(0)' }
  ], { delay: 250, duration: 200, easing });
  Array.from(items.children).forEach((row, i) => {
    row.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 220, delay: Math.min(i, 4) * 60, easing, fill: 'backwards'
    });
  });
}

cartButton.onclick = openCart;
byId('close-cart').onclick = () => dialog.close();
byId('review').onclick = () => {
  if (!cart.length) return;
  const delivery = byId('mode').value === 'delivery';
  const lines = cart.map(({ product, flavor, quantity }) => {
    const description = [product.detail, flavor].filter(Boolean).join(' · ');
    return quantity + ' × ' + product.name + ' (' + description + ') · ' +
      price(product.price) + ' c/u = ' + price(product.price * quantity);
  });
  const message = ['¡Hola, Ember & Bun! Quisiera pedir:', ...lines, '', 'Total de productos: ' + price(total())];
  message.push(delivery
    ? 'Delivery. Compartiré mi ubicación en este chat. ¿Cuánto cuesta el envío?'
    : 'Recojo en el local.');
  const note = byId('note').value.trim();
  if (note) message.push('Nota: ' + note);
  message.push('¿Me confirman el pedido y el tiempo de espera?');
  byId('preview').textContent = message.join('\n');
  byId('hint').textContent = delivery
    ? 'Adjunta tu ubicación en WhatsApp. El costo del envío queda por confirmar.'
    : 'Confirma el horario de recojo en WhatsApp.';
  whatsappLink(byId('send'), byId('preview').textContent);
  byId('checkout').hidden = true;
  byId('summary').hidden = false;
  byId('send').focus();
};
byId('edit').onclick = () => {
  byId('summary').hidden = true;
  byId('checkout').hidden = false;
  byId('mode').focus();
};

const contact = byId('contact');
const contactLink = byId('contact-link');
contact.addEventListener('input', () => { contactLink.hidden = true; });
contact.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(contact);
  const name = fields.get('name').trim();
  const message = fields.get('mensaje').trim();
  if (!name || !message) {
    contact.elements.namedItem(name ? 'mensaje' : 'name').focus();
    return;
  }
  whatsappLink(contactLink, '¡Hola, Ember & Bun! Soy ' + name + '.\n' +
    fields.get('motivo') + ': ' + message);
  contactLink.hidden = false;
  contactLink.focus();
});

renderCart();
