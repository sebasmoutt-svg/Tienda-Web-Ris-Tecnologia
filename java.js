const carouselTrack = document.querySelector(".carrusel-pista");
const carouselSlides = document.querySelectorAll(".carrusel-diapositiva");
const carouselDots = document.querySelectorAll(".carrusel-punto");
const previousButton = document.querySelector(".carrusel-anterior");
const nextButton = document.querySelector(".carrusel-siguiente");
const mobileMenuButton = document.querySelector(".btn-menu-movil");
const mobileMenuBackdrop = document.querySelector(".menu-fondo");
const mobileMenuCloseButton = document.querySelector(".menu-cerrar-movil");
const topBar = document.querySelector(".barra-superior");

function closeMobileMenu() {
	topBar?.classList.remove("menu-abierto");
	mobileMenuButton?.setAttribute("aria-expanded", "false");
	mobileMenuButton?.setAttribute("aria-label", "Abrir menú");
}

mobileMenuButton?.addEventListener("click", () => {
	const isOpen = topBar?.classList.toggle("menu-abierto") ?? false;
	mobileMenuButton.setAttribute("aria-expanded", String(isOpen));
	mobileMenuButton.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
});

mobileMenuBackdrop?.addEventListener("click", closeMobileMenu);
mobileMenuCloseButton?.addEventListener("click", closeMobileMenu);
document.querySelectorAll(".menu-izquierda a").forEach((link) => {
	link.addEventListener("click", closeMobileMenu);
});
document.addEventListener("keydown", (event) => {
	if (event.key === "Escape") closeMobileMenu();
});

if (carouselTrack && carouselSlides.length && carouselDots.length) {
	let activeSlide = 0;

	function showSlide(index) {
		activeSlide = (index + carouselSlides.length) % carouselSlides.length;
		carouselTrack.style.transform = `translateX(-${activeSlide * 100}%)`;

		carouselDots.forEach((dot, dotIndex) => {
			const isActive = dotIndex === activeSlide;
			dot.classList.toggle("activo", isActive);

			if (isActive) {
				dot.setAttribute("aria-current", "true");
			} else {
				dot.removeAttribute("aria-current");
			}
		});
	}

	previousButton?.addEventListener("click", () => showSlide(activeSlide - 1));
	nextButton?.addEventListener("click", () => showSlide(activeSlide + 1));

	carouselDots.forEach((dot, index) => {
		dot.addEventListener("click", () => showSlide(index));
	});
}

const catalog = window.productosCatalogo || [];
const productGrid = document.querySelector(".productos");

function assetUrl(path) {
	return encodeURI(path);
}

function formatPrice(price) {
	return price === null ? "Consultar precio" : `$${price.toFixed(2)} USD`;
}

function fallbackImageUrl(label) {
	const safeLabel = (label || "Imagen no disponible")
		.replace(/[&<>"']/g, "")
		.slice(0, 80);
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="#f3eff5"/><rect x="80" y="80" width="440" height="440" rx="24" fill="#fff" stroke="#d8cbd8" stroke-width="4"/><path d="M190 390l70-75 55 58 45-48 50 65H190z" fill="#d84fc3" opacity=".35"/><circle cx="245" cy="245" r="38" fill="#d84fc3" opacity=".25"/><text x="300" y="485" text-anchor="middle" fill="#6b5669" font-family="Arial" font-size="20">${safeLabel}</text></svg>`;
	return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function bindImageFallback(image, images, label) {
	let attempted = 0;
	const alternatives = [...new Set((images || []).map(assetUrl))];
	image.addEventListener("error", () => {
		if (attempted < alternatives.length) {
			image.src = alternatives[attempted++];
			return;
		}
		image.onerror = null;
		image.classList.add("imagen-no-disponible");
		image.src = fallbackImageUrl(label);
	});
}

const cartStorageKey = "ris-cart";

// localStorage conserva el carrito al cerrar y volver a abrir el navegador.
function readCart() {
	try {
		const savedCart = JSON.parse(localStorage.getItem(cartStorageKey) || "[]");
		if (!Array.isArray(savedCart)) return [];
		return savedCart
			.filter((item) => catalog.some((product) => product.id === item.id))
			.map((item) => ({
				id: item.id,
				quantity: Math.max(1, Math.min(10, Math.floor(Number(item.quantity) || 1)))
			}));
	} catch {
		return [];
	}
}

function saveCart(items) {
	try {
		localStorage.setItem(cartStorageKey, JSON.stringify(items));
	} catch {
		return;
	}
	window.dispatchEvent(new Event("ris-cart-updated"));
}

function cartDetails() {
	return readCart().map((item) => ({
		...item,
		product: catalog.find((product) => product.id === item.id)
	}));
}

function cartTotals(items) {
	return items.reduce((totals, item) => {
		totals.quantity += item.quantity;
		if (item.product.price === null) {
			totals.pendingPrice = true;
		} else {
			totals.subtotal += item.product.price * item.quantity;
		}
		return totals;
	}, { quantity: 0, subtotal: 0, pendingPrice: false });
}

const cartLayer = document.createElement("div");
cartLayer.className = "carrito-capa";
cartLayer.innerHTML = `
	<div class="carrito-fondo" data-cerrar-carrito></div>
	<aside class="carrito-panel" role="dialog" aria-modal="true" aria-labelledby="carrito-titulo" aria-hidden="true">
		<header class="carrito-encabezado">
			<h2 id="carrito-titulo">Tu carrito</h2>
			<button class="carrito-cerrar" type="button" aria-label="Cerrar carrito">&times;</button>
		</header>
		<div class="carrito-lineas"></div>
		<div class="carrito-vacio" hidden>Tu carrito está vacío.<a href="index.html#productos">Seguir comprando</a></div>
		<footer class="carrito-pie">
			<div class="carrito-subtotal"><span>Subtotal</span><strong>$0.00 USD</strong></div>
			<p class="carrito-nota" hidden>El subtotal no incluye productos por cotizar; el total se confirma por WhatsApp.</p>
			<button class="carrito-vaciar" type="button">Vaciar carrito</button>
			<a class="btn-comprar carrito-pagar" href="pago.html" target="_blank" rel="noopener">Pagar pedido</a>
		</footer>
	</aside>`;
document.body.append(cartLayer);

const cartPanel = cartLayer.querySelector(".carrito-panel");
const cartLines = cartLayer.querySelector(".carrito-lineas");

function renderCart() {
	const items = cartDetails();
	const totals = cartTotals(items);
	cartLines.replaceChildren();
	cartLayer.querySelector(".carrito-vacio").hidden = items.length > 0;
	cartLayer.querySelector(".carrito-pie").hidden = items.length === 0;
	cartLayer.querySelector(".carrito-subtotal strong").textContent = `$${totals.subtotal.toFixed(2)} USD`;
	cartLayer.querySelector(".carrito-nota").hidden = !totals.pendingPrice;
	cartLayer.querySelector(".carrito-pagar").setAttribute("aria-label", `Pagar pedido con ${totals.quantity} productos`);

	document.querySelectorAll(".cart-count").forEach((badge) => {
		badge.textContent = String(totals.quantity);
		badge.hidden = totals.quantity === 0;
	});

	items.forEach((item) => {
		const row = document.createElement("article");
		row.className = "carrito-item";
		const image = document.createElement("img");
		image.className = "carrito-item-imagen";
		image.src = assetUrl(item.product.images[0]);
		image.alt = "";
		bindImageFallback(image, item.product.images, item.product.name);
		const body = document.createElement("div");
		body.className = "carrito-item-cuerpo";
		const name = document.createElement("a");
		name.className = "carrito-item-nombre";
		name.href = `producto.html?id=${encodeURIComponent(item.id)}`;
		name.textContent = item.product.name;
		const unitPrice = document.createElement("p");
		unitPrice.className = "carrito-item-precio";
		unitPrice.textContent = formatPrice(item.product.price);
		const controls = document.createElement("div");
		controls.className = "carrito-controles";
		const decrease = document.createElement("button");
		decrease.type = "button";
		decrease.textContent = "−";
		decrease.setAttribute("aria-label", `Reducir ${item.product.name}`);
		decrease.disabled = item.quantity <= 1;
		const quantity = document.createElement("span");
		quantity.textContent = String(item.quantity);
		quantity.setAttribute("aria-label", `${item.quantity} unidades`);
		const increase = document.createElement("button");
		increase.type = "button";
		increase.textContent = "+";
		increase.setAttribute("aria-label", `Aumentar ${item.product.name}`);
		increase.disabled = item.quantity >= 10;
		const remove = document.createElement("button");
		remove.type = "button";
		remove.className = "carrito-quitar";
		remove.textContent = "Quitar";
		remove.setAttribute("aria-label", `Quitar ${item.product.name} del carrito`);
		controls.append(decrease, quantity, increase, remove);
		body.append(name, unitPrice, controls);
		const lineTotal = document.createElement("strong");
		lineTotal.className = "carrito-item-total";
		lineTotal.textContent = item.product.price === null
			? "Por cotizar"
			: `$${(item.product.price * item.quantity).toFixed(2)}`;
		row.append(image, body, lineTotal);
		cartLines.append(row);

		function updateQuantity(change) {
			const nextCart = readCart().map((entry) => entry.id === item.id
				? { ...entry, quantity: Math.max(1, Math.min(10, entry.quantity + change)) }
				: entry);
			saveCart(nextCart);
		}

		decrease.addEventListener("click", () => updateQuantity(-1));
		increase.addEventListener("click", () => updateQuantity(1));
		remove.addEventListener("click", () => saveCart(readCart().filter((entry) => entry.id !== item.id)));
	});
}

function openCart() {
	cartLayer.classList.add("abierto");
	cartPanel.setAttribute("aria-hidden", "false");
	document.body.classList.add("carrito-abierto");
	cartLayer.querySelector(".carrito-cerrar").focus();
}

function closeCart() {
	cartLayer.classList.remove("abierto");
	cartPanel.setAttribute("aria-hidden", "true");
	document.body.classList.remove("carrito-abierto");
}

document.querySelectorAll(".btn-carrito").forEach((button) => button.addEventListener("click", openCart));
cartLayer.querySelector(".carrito-cerrar").addEventListener("click", closeCart);
// Vaciar usa el mismo guardado que el resto de cambios del carrito.
cartLayer.querySelector(".carrito-vaciar").addEventListener("click", () => saveCart([]));
cartLayer.querySelector(".carrito-fondo").addEventListener("click", closeCart);
document.addEventListener("keydown", (event) => {
	if (event.key === "Escape") closeCart();
});
window.addEventListener("ris-cart-updated", renderCart);
window.addEventListener("storage", renderCart);
renderCart();

function createProductCard(product) {
	const card = document.createElement("a");
	card.className = "producto-card";
	card.dataset.productName = product.name.toLocaleLowerCase("es");
	card.dataset.category = productCategories[product.id];
	card.href = `producto.html?id=${encodeURIComponent(product.id)}`;
	card.target = "_blank";
	card.rel = "noopener";
	card.setAttribute("aria-label", `Abrir ${product.name}`);

	const imageFrame = document.createElement("div");
	imageFrame.className = "producto-foto";
	const primaryImage = document.createElement("img");
	primaryImage.src = assetUrl(product.images[0]);
	primaryImage.alt = product.name;
	primaryImage.loading = "eager";
	bindImageFallback(primaryImage, product.images, product.name);
	const secondaryImage = document.createElement("img");
	secondaryImage.src = assetUrl(product.images[1] || product.images[0]);
	secondaryImage.alt = "";
	secondaryImage.className = "producto-foto-secundaria";
	secondaryImage.loading = "eager";
	bindImageFallback(secondaryImage, product.images, product.name);
	imageFrame.append(primaryImage, secondaryImage);

	const title = document.createElement("h2");
	title.textContent = product.name;
	const price = document.createElement("p");
	price.className = "producto-precio";
	price.textContent = formatPrice(product.price);
	const buyLabel = document.createElement("span");
	buyLabel.className = "btn-comprar";
	buyLabel.textContent = "Comprar";

	card.append(imageFrame, title, price, buyLabel);
	return card;
}

const bestSellerIds = [
	"soporte-portatil-nogal",
	"proyector-hy300",
	"lampara-g-mini",
	"consola-game-stick-m8",
	"reloj-hk10-pro-max"
];
const productCategories = {
	"cable-carga-rapida": "accesorios",
	"kit-carga-rapida-240w": "accesorios",
	"arrancador-multifuncion-rjld": "accesorios",
	"gamepad-d11": "gaming",
	"gamepad-d7-stretch": "gaming",
	"gamepad-ab01": "gaming",
	"lampara-pizarra-led": "smart-home",
	"tira-led-tv-rgbic": "smart-home",
	"soporte-magnetico-dual": "accesorios",
	"soporte-pro-360": "accesorios",
	"soporte-portatil-nogal": "accesorios",
	"peluche-murder-drones": "accesorios",
	"proyector-hy300": "smart-home",
	"consola-game-stick-m8": "gaming",
	"lampara-g-grande": "smart-home",
	"reloj-hk10-pro-max": "accesorios",
	"lampara-g-mini": "smart-home",
	"smartwatch-ultra3-mvp250": "accesorios"
};
const usefulTechnologyIds = [
	"proyector-hy300",
	"consola-game-stick-m8",
	"lampara-g-grande",
	"lampara-g-mini",
	"lampara-pizarra-led",
	"tira-led-tv-rgbic"
];
const usefulTechnologyGrid = document.querySelector(".productos-tecnologia-util");
const bestSellerGrid = document.querySelector(".productos-mas-vendidos");

if (productGrid) {
	[...catalog].reverse().forEach((product) => productGrid.append(createProductCard(product)));
	usefulTechnologyIds.forEach((id) => {
		const product = catalog.find((item) => item.id === id);
		if (product) usefulTechnologyGrid?.append(createProductCard(product));
	});
	bestSellerIds.forEach((id) => {
		const product = catalog.find((item) => item.id === id);
		if (product) bestSellerGrid?.append(createProductCard(product));
	});

	const searchInput = document.querySelector(".input-busqueda");
	const searchQuery = new URLSearchParams(location.search).get("buscar") || "";
	if (searchInput) searchInput.value = searchQuery;
	// Oculta cada bloque cuando la búsqueda no deja productos visibles.
	function filterProducts() {
		const query = searchInput?.value.trim().toLocaleLowerCase("es") || "";
		const category = document.querySelector(".filtro-categoria")?.value || "todos";
		const isCategoryFilterActive = category !== "todos";
		const featuredSection = productGrid.closest(".catalogo-seccion");
		const featuredTitle = featuredSection?.querySelector(".destacado");
		if (featuredTitle) featuredTitle.textContent = isCategoryFilterActive ? "Productos" : "Nuevo y Destacado";
		document.querySelectorAll(".catalogo-seccion").forEach((section) => {
			section.hidden = isCategoryFilterActive && section !== featuredSection;
		});
		document.querySelectorAll(".catalogo-seccion").forEach((section) => {
			const cards = section.querySelectorAll(".producto-card");
			cards.forEach((card) => {
				const matchesSearch = card.dataset.productName.includes(query);
				const matchesCategory = category === "todos" || card.dataset.category === category;
				card.hidden = !matchesSearch || !matchesCategory;
			});
			if (!isCategoryFilterActive || section === featuredSection) {
				section.hidden = ![...cards].some((card) => !card.hidden);
			}
		});
	}
	filterProducts();
	searchInput?.addEventListener("input", filterProducts);
	document.querySelector(".filtro-categoria")?.addEventListener("change", filterProducts);
}

document.querySelectorAll(".input-busqueda").forEach((searchInput) => {
	if (productGrid) return;
	searchInput.addEventListener("keydown", (event) => {
		if (event.key === "Enter" && searchInput.value.trim()) {
			location.href = `index.html?buscar=${encodeURIComponent(searchInput.value.trim())}#productos`;
		}
	});
});

const detailRoot = document.querySelector(".detalle-producto");

if (detailRoot) {
	const product = catalog.find((item) => item.id === new URLSearchParams(location.search).get("id"));

	if (!product) {
		detailRoot.textContent = "No se encontró este producto.";
	} else {
		const mainImage = detailRoot.querySelector(".detalle-imagen-principal");
		const thumbnails = detailRoot.querySelector(".detalle-miniaturas");
		const description = detailRoot.querySelector(".detalle-descripcion");
		const price = detailRoot.querySelector(".detalle-precio");
		const title = detailRoot.querySelector(".detalle-titulo");
		const previous = detailRoot.querySelector(".detalle-anterior");
		const next = detailRoot.querySelector(".detalle-siguiente");
		const addButton = detailRoot.querySelector(".agregar-carrito");
		let activeImage = 0;
		bindImageFallback(mainImage, product.images, product.name);

		title.textContent = product.name;
		price.textContent = formatPrice(product.price);
		description.textContent = product.description;

		function showImage(index) {
			activeImage = (index + product.images.length) % product.images.length;
			mainImage.src = assetUrl(product.images[activeImage]);
			mainImage.alt = `${product.name}, imagen ${activeImage + 1}`;
			thumbnails.querySelectorAll("button").forEach((button, buttonIndex) => {
				button.classList.toggle("activo", buttonIndex === activeImage);
				button.setAttribute("aria-pressed", String(buttonIndex === activeImage));
			});
		}

		product.images.forEach((imagePath, index) => {
			const button = document.createElement("button");
			button.type = "button";
			button.className = "detalle-miniatura";
			button.setAttribute("aria-label", `Ver imagen ${index + 1}`);
			button.setAttribute("aria-pressed", "false");
			const image = document.createElement("img");
			image.src = assetUrl(imagePath);
			image.alt = "";
			image.loading = "eager";
			bindImageFallback(image, product.images, product.name);
			button.append(image);
			button.addEventListener("click", () => showImage(index));
			thumbnails.append(button);
		});

		previous.addEventListener("click", () => showImage(activeImage - 1));
		next.addEventListener("click", () => showImage(activeImage + 1));
		showImage(0);

		addButton.addEventListener("click", () => {
			const cart = readCart();
			const existingItem = cart.find((item) => item.id === product.id);
			if (existingItem) {
				if (existingItem.quantity >= 10) {
					addButton.textContent = "Máximo 10 unidades";
					return;
				}
				existingItem.quantity += 1;
			} else {
				cart.push({ id: product.id, quantity: 1 });
			}
			saveCart(cart);
			addButton.textContent = "Agregado al carrito";
			addButton.classList.add("agregado");
			openCart();
		});
	}
}

const checkoutSummary = document.querySelector("#resumen-pedido");

if (checkoutSummary) {
	const checkoutLink = document.querySelector("#whatsapp-pedido");
	const items = cartDetails();
	const totals = cartTotals(items);
	const subtotal = document.querySelector(".pago-subtotal");
	const pendingNote = document.querySelector(".pago-nota-precio");
	const messageLines = [];

	checkoutSummary.replaceChildren();
	items.forEach((item) => {
		const row = document.createElement("article");
		row.className = "pago-item";
		const image = document.createElement("img");
		image.src = assetUrl(item.product.images[0]);
		image.alt = "";
		bindImageFallback(image, item.product.images, item.product.name);
		const detail = document.createElement("div");
		detail.className = "pago-item-detalle";
		const name = document.createElement("strong");
		name.textContent = item.product.name;
		const units = document.createElement("span");
		units.textContent = `${item.quantity} ${item.quantity === 1 ? "unidad" : "unidades"}`;
		const lineTotal = document.createElement("strong");
		lineTotal.className = "pago-item-total";
		if (item.product.price === null) {
			lineTotal.textContent = "Por cotizar";
			messageLines.push(`• ${item.quantity} × ${item.product.name} — precio por confirmar`);
		} else {
			const total = item.product.price * item.quantity;
			lineTotal.textContent = `$${total.toFixed(2)} USD`;
			messageLines.push(`• ${item.quantity} × ${item.product.name} — $${total.toFixed(2)} USD`);
		}
		detail.append(name, units);
		row.append(image, detail, lineTotal);
		checkoutSummary.append(row);
	});

	subtotal.textContent = `$${totals.subtotal.toFixed(2)} USD`;
	pendingNote.textContent = totals.pendingPrice ? "Hay productos por cotizar; el monto final se confirma por WhatsApp." : "";
	if (items.length) {
		// WhatsApp recibe una línea por producto y un total claro para el cliente.
		const orderMessage = [
			"Hola, quiero realizar este pedido en RIS Tecnología:",
			messageLines.join("\n\n"),
			`*${totals.pendingPrice ? "Total parcial" : "Total"}: $${totals.subtotal.toFixed(2)} USD*`,
			"¿Me confirman disponibilidad y costo de envío?"
		].join("\n\n");
		checkoutLink.href = `https://wa.me/584123260875?text=${encodeURIComponent(orderMessage)}`;
	} else {
		const empty = document.createElement("p");
		empty.className = "pago-vacio";
		empty.textContent = "Todavía no agregaste productos al carrito.";
		checkoutSummary.append(empty);
		checkoutLink.href = "index.html#productos";
		checkoutLink.textContent = "Volver a productos";
		checkoutLink.classList.add("deshabilitado");
	}
}
