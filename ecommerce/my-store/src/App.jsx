import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useParams
} from "react-router-dom";

function AppContent() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState(() => {
    return JSON.parse(localStorage.getItem("cart")) || [];
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch products from API
  useEffect(() => {
    fetch("https://fakestoreapi.com/products")
      .then(response => {
        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }
        return response.json();
      })
      .then(data => {
        setProducts(data);
        setLoading(false);
      })
      .catch(() => {
        setError("Unable to load products. Please try again.");
        setLoading(false);
      });
  }, []);

  // Save cart in localStorage
  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  // Add product to cart
  const addToCart = (product) => {
    setCart(previousCart => {
      const existing = previousCart.find(
        item => item.id === product.id
      );

      if (existing) {
        return previousCart.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previousCart, { ...product, quantity: 1 }];
    });
  };

  // Increase quantity
  const increaseQuantity = (id) => {
    setCart(previousCart =>
      previousCart.map(item =>
        item.id === id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    );
  };

  // Decrease quantity
  const decreaseQuantity = (id) => {
    setCart(previousCart =>
      previousCart
        .map(item =>
          item.id === id
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter(item => item.quantity > 0)
    );
  };

  // Remove product
  const removeFromCart = (id) => {
    setCart(previousCart =>
      previousCart.filter(item => item.id !== id)
    );
  };

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity, 0
  );

  return (
    <BrowserRouter>
      <header className="navbar">
        <Link to="/" className="logo">MyStore</Link>

        <nav>
          <Link to="/">Home</Link>
          <Link to="/cart">Cart ({cartCount})</Link>
        </nav>
      </header>

      <Routes>
        <Route
          path="/"
          element={
            <Home
              products={products}
              loading={loading}
              error={error}
              addToCart={addToCart}
            />
          }
        />

        <Route
          path="/product/:id"
          element={
            <ProductDetails
              products={products}
              loading={loading}
              error={error}
              addToCart={addToCart}
            />
          }
        />

        <Route
          path="/cart"
          element={
            <CartPage
              cart={cart}
              increaseQuantity={increaseQuantity}
              decreaseQuantity={decreaseQuantity}
              removeFromCart={removeFromCart}
            />
          }
        />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

// Home page
function Home({ products, loading, error, addToCart }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("default");

  const categories = [
    ...new Set(products.map(product => product.category))
  ];

  let filteredProducts = products.filter(product => {
    const matchesSearch = product.title
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      category === "all" || product.category === category;

    return matchesSearch && matchesCategory;
  });

  if (sort === "low") {
    filteredProducts.sort((a, b) => a.price - b.price);
  } else if (sort === "high") {
    filteredProducts.sort((a, b) => b.price - a.price);
  }

  if (loading) return <h2 className="message">Loading products...</h2>;
  if (error) return <h2 className="message">{error}</h2>;

  return (
    <main className="container">
      <h1>Welcome to MyStore</h1>
      <p>Find your favourite products here!</p>

      <div className="filters">
        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
        >
          <option value="all">All Categories</option>
          {categories.map(item => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>

        <select
          value={sort}
          onChange={e => setSort(e.target.value)}
        >
          <option value="default">Sort Products</option>
          <option value="low">Price: Low to High</option>
          <option value="high">Price: High to Low</option>
        </select>
      </div>

      <div className="product-grid">
        {filteredProducts.map(product => (
          <div className="product-card" key={product.id}>
            <img src={product.image} alt={product.title} />

            <h3>{product.title}</h3>

            <p className="price">${product.price}</p>
            <p>⭐ {product.rating.rate} / 5</p>

            <Link to={`/product/${product.id}`}>
              View Details
            </Link>

            <button onClick={() => addToCart(product)}>
              Add to Cart
            </button>
          </div>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <p className="message">No products found.</p>
      )}
    </main>
  );
}

// Product details page
function ProductDetails({ products, loading, error, addToCart }) {
  const { id } = useParams();

  if (loading) return <h2 className="message">Loading product...</h2>;
  if (error) return <h2 className="message">{error}</h2>;

  const product = products.find(item => item.id === Number(id));

  if (!product) {
    return <NotFound />;
  }

  return (
    <main className="details">
      <img src={product.image} alt={product.title} />

      <div>
        <h1>{product.title}</h1>
        <h2 className="price">${product.price}</h2>
        <p>{product.description}</p>
        <p>Category: {product.category}</p>
        <p>Rating: ⭐ {product.rating.rate}</p>

        <button onClick={() => addToCart(product)}>
          Add to Cart
        </button>

        <p><Link to="/">Back to Products</Link></p>
      </div>
    </main>
  );
}

// Cart page
function CartPage({
  cart,
  increaseQuantity,
  decreaseQuantity,
  removeFromCart
}) {
  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity, 0
  );

  if (cart.length === 0) {
    return (
      <main className="message">
        <h1>Your Cart is Empty</h1>
        <Link to="/">Continue Shopping</Link>
      </main>
    );
  }

  return (
    <main className="container">
      <h1>Shopping Cart</h1>

      {cart.map(item => (
        <div className="cart-item" key={item.id}>
          <img src={item.image} alt={item.title} />

          <div>
            <h3>{item.title}</h3>
            <p>${item.price}</p>

            <button onClick={() => decreaseQuantity(item.id)}>
              -
            </button>

            <span className="quantity">{item.quantity}</span>

            <button onClick={() => increaseQuantity(item.id)}>
              +
            </button>

            <button
              className="remove"
              onClick={() => removeFromCart(item.id)}
            >
              Remove
            </button>
          </div>
        </div>
      ))}

      <h2 className="total">Grand Total: ${total.toFixed(2)}</h2>
      <Link to="/">Continue Shopping</Link>
    </main>
  );
}

// 404 page
function NotFound() {
  return (
    <main className="message">
      <h1>404 - Page Not Found</h1>
      <Link to="/">Go to Home</Link>
    </main>
  );
}

export default AppContent;