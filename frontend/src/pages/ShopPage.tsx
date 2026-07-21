import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCategories, getProducts, searchProducts, addToCart, getSKUs, getProduct } from '../api';
import type { Product, CategorySimple, SKU } from '../types';

export default function ShopPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategorySimple[]>([]);
  const [searchText, setSearchText] = useState('');
  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Product detail states
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [skus, setSkus] = useState<SKU[]>([]);
  const [selectedSkuId, setSelectedSkuId] = useState<number | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  async function loadInitialData() {
    try {
      const [categoryData, productData] = await Promise.all([
        getCategories(),
        getProducts(),
      ]);
      setCategories(categoryData);
      const activeProducts = productData.filter((item) => item.is_active);
      setProducts(activeProducts);
      if (activeProducts.length > 0) {
        await loadProductDetail(activeProducts[0].id);
      }
    } catch (err) {
      setErrorMessage((err as Error).message);
    }
  }

  async function loadProducts(categoryId: number | null = activeCategoryId, keyword: string = searchText) {
    try {
      setErrorMessage('');
      const data = await getProducts(categoryId ?? undefined, keyword || undefined);
      const activeProducts = data.filter((item) => item.is_active);
      setProducts(activeProducts);
      if (activeProducts.length > 0) {
        await loadProductDetail(activeProducts[0].id);
      } else {
        setSelectedProduct(null);
        setSkus([]);
      }
    } catch (err) {
      setErrorMessage((err as Error).message);
    }
  }

  async function handleSearch() {
    try {
      setErrorMessage('');
      let result: Product[];
      if (searchText.trim()) {
        result = await searchProducts(searchText);
      } else {
        result = await getProducts(activeCategoryId ?? undefined);
      }
      const activeProducts = result.filter((item) => item.is_active);
      setProducts(activeProducts);
      if (activeProducts.length > 0) {
        await loadProductDetail(activeProducts[0].id);
      } else {
        setSelectedProduct(null);
        setSkus([]);
      }
    } catch (err) {
      setErrorMessage((err as Error).message);
    }
  }

  async function loadProductDetail(productId: number) {
    try {
      setLoadingDetail(true);
      const [product, skuData] = await Promise.all([
        getProduct(productId),
        getSKUs(productId),
      ]);
      setSelectedProduct(product);
      setSkus(skuData.filter((sku) => sku.is_active));
      setSelectedSkuId(skuData[0]?.id ?? null);
    } catch (err) {
      setErrorMessage((err as Error).message);
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleAddToCart() {
    if (!selectedSkuId) {
      setStatusMessage('请先选择 SKU');
      return;
    }
    try {
      await addToCart(selectedSkuId, 1);
      setStatusMessage('已加入购物车 ✅');
    } catch (err) {
      setErrorMessage((err as Error).message);
    }
  }

  const handleSelectProduct = (productId: number) => {
    loadProductDetail(productId);
  };

  return (
    <div className="shop-layout">
      {/* Search & category bar */}
      <section className="hero-bar">
        <div className="search-box">
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="搜索商品名称或描述..."
          />
          <button onClick={handleSearch}>🔍 搜索</button>
        </div>
        <div className="tag-row">
          <button
            className={`chip ${activeCategoryId === null ? 'active' : ''}`}
            onClick={() => { setActiveCategoryId(null); loadProducts(null, searchText); }}
          >
            全部
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              className={`chip ${activeCategoryId === category.id ? 'active' : ''}`}
              onClick={() => { setActiveCategoryId(category.id); loadProducts(category.id, searchText); }}
            >
              {category.name}
            </button>
          ))}
        </div>
      </section>

      {errorMessage && <div className="message error">{errorMessage}</div>}
      {statusMessage && <div className="message">{statusMessage}</div>}

      <div className="shop-content-grid">
        {/* Product list */}
        <section className="product-list-panel">
          <h3>商品列表</h3>
          <div className="product-grid">
            {products.map((product) => (
              <div
                key={product.id}
                className={`product-card ${selectedProduct?.id === product.id ? 'selected' : ''}`}
                onClick={() => handleSelectProduct(product.id)}
              >
                <div className="product-card-body">
                  <h4>{product.name}</h4>
                  <p className="product-desc">{product.description || '暂无描述'}</p>
                  <div className="product-meta">
                    <span className="price">¥{product.price}</span>
                    <span className="stock">库存 {product.stock}</span>
                  </div>
                  <span className="category-tag">{product.category?.name}</span>
                </div>
                <div className="product-card-actions">
                  <button
                    className="detail-btn"
                    onClick={(e) => { e.stopPropagation(); navigate(`/product/${product.id}`); }}
                  >
                    查看详情
                  </button>
                </div>
              </div>
            ))}
            {products.length === 0 && (
              <div className="empty-state">暂无商品</div>
            )}
          </div>
        </section>

        {/* Product detail panel */}
        <aside className="detail-panel">
          {loadingDetail && <div className="card"><p>加载中...</p></div>}
          {selectedProduct && !loadingDetail && (
            <section className="card detail-card">
              <div className="card-header">
                <h3>{selectedProduct.name}</h3>
                <span className="price">¥{selectedProduct.price}</span>
              </div>
              <p className="product-desc">{selectedProduct.description}</p>
              <div className="product-meta-row">
                <span>库存：{selectedProduct.stock}</span>
                <span>分类：{selectedProduct.category?.name}</span>
              </div>
              {selectedProduct.tags && selectedProduct.tags.length > 0 && (
                <div className="tag-row">
                  {selectedProduct.tags.map((tag) => (
                    <span key={tag.id} className="chip">{tag.name}</span>
                  ))}
                </div>
              )}
              <div className="sku-section">
                <h4>规格选择</h4>
                <div className="sku-list">
                  {skus.map((sku) => (
                    <button
                      key={sku.id}
                      className={`sku-pill ${selectedSkuId === sku.id ? 'active' : ''}`}
                      onClick={() => setSelectedSkuId(sku.id)}
                    >
                      {sku.name} · ¥{sku.price}
                      {sku.stock <= 0 && ' (缺货)'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="detail-actions">
                <button className="primary-btn" onClick={handleAddToCart}>🛒 加入购物车</button>
                <button
                  className="secondary-btn"
                  onClick={() => navigate(`/product/${selectedProduct.id}`)}
                >
                  📋 查看完整详情
                </button>
              </div>
            </section>
          )}
          {!selectedProduct && !loadingDetail && (
            <div className="card empty-state">请选择一个商品查看详情</div>
          )}
        </aside>
      </div>
    </div>
  );
}
