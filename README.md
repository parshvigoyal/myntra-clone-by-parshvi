# 🛍️ Myntra Clone: a working store frontend

A **Myntra-inspired e-commerce frontend** built with plain **HTML, CSS and JavaScript**. No frameworks and no backend: everything runs in the browser, and your bag and wishlist are saved in `localStorage`.

**Live demo:** https://parshvigoyal.github.io/myntra-clone-by-parshvi/

> Practice project by Parshvi Goyal. Not affiliated with Myntra. Orders are simulated: nothing is charged or shipped.

---

## 🚀 Features

- 🔍 **Live search** across brand, product name, category and tags (press `/` to jump to the search box)
- 🗂️ **Category filters** from the header (Men, Women, Kids, Home & Living, Beauty), shareable as links like `#women`
- 💸 **Price and discount filters**, with removable filter chips and "Clear all"
- ↕️ **Sorting** by popularity, what's new, discount, price or rating
- 👀 **Quick view** for any product: bigger photo, delivery date, return policy
- ❤️ **Wishlist** with a heart on every card, its own page and "Move to bag"
- 🛒 **Bag** with quantity controls, remove, "Move to wishlist", and live price details
- 🏷️ **Coupons**: try `MYNTRA10` (10% off) or `FIRST200` (₹200 off)
- 🚚 **Free convenience fee** above ₹999, with a hint showing how much more to add
- ✅ **Demo checkout** that clears the bag and shows an order reference
- 📱 **Responsive** layout down to phone width, keyboard-friendly, with visible focus states

---

## 🗂️ Project structure

```
index.html            product listing with search, filters and sorting
pages/bag.html        bag and price details
pages/wishlist.html   saved items
data/items.js         product catalogue
scripts/index.js      all store logic (state, rendering, events)
css/index.css         base styles
css/bag.css           bag page styles
css/store.css         filters, wishlist, quick view, toasts, mobile layout
```

To add a product, add an entry to `data/items.js` with a `category` (`men`, `women`, `kids`, `home` or `beauty`) and drop its photo in `images/`.

---

## 🛠️ Tech Stack

- 🌐 HTML5
- 🎨 CSS3 (grid, sticky header, `<dialog>`)
- ⚙️ Vanilla JavaScript (ES2020) with `localStorage`

---

## 👩‍💻 Author

**Parshvi Goyal**
CSE-AIML Student 🚀
[Portfolio](https://parshvigoyal.github.io/parshvi-portfolio/) · [GitHub](https://github.com/parshvigoyal)

---

## ⭐ Support

If you like this project, give it a ⭐ on GitHub!
