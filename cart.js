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

function addProduct(product, selected) {
  const flavor = selected.join(' + ');
  const existing = cart.find(item => item.product === product && item.flavor === flavor);
  if (existing) existing.quantity++;
  else cart.push({ product, flavor, quantity: 1 });
  openCart();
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
  add.onclick = () => addProduct(product, selectors.map(select => select.value));
  row.append(info, add);
  byId('products').append(row);
}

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
  cart.forEach(({ product, flavor, quantity }, index) => {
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
    row.append(info, controls, element('b', price(quantity * product.price)));
    items.append(row);
  });
  byId('cart-count').textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
  byId('total').textContent = price(total());
  byId('review').disabled = !cart.length;
  byId('checkout').hidden = !cart.length;
  byId('summary').hidden = true;
}

function openCart() {
  renderCart();
  dialog.showModal();
  byId('close-cart').focus();
}

byId('open-cart').onclick = openCart;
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
